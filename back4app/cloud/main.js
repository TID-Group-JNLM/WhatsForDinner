//Cloud Code runs on the Back4App server. Deploy it with "b4a deploy" from the back4app folder (see README)
//useMasterKey lets the server skip the ACLs. The master key itself is only on the server, never in this repo

//returns the members of the logged in user's own family with their role
//_User rows are private (only the owner can read them), so the browser cannot find the other members itself
Parse.Cloud.define(
  "getFamilyMembers",
  async (request) => {
    //the family is read on the server, so a user cannot ask for another family's members
    const family = request.user.get("family");
    if (!family) {
      throw new Parse.Error(
        Parse.Error.OBJECT_NOT_FOUND,
        "You are not in a family",
      );
    }

    const query = new Parse.Query(Parse.User);
    query.equalTo("family", family);
    query.ascending("name");
    const members = await query.find({ useMasterKey: true });

    //only send what the page needs. Not the username, because it is the email
    return members.map((member) => ({
      id: member.id,
      name: member.get("name"),
      role: member.get("role"),
    }));
  },
  { requireUser: true },
);

//the only roles the app knows, anything else is refused
const ROLES = ["parent", "child"];

//lets a parent change the role of another member of their own family
//the browser cannot do this itself, because a user can only save their own _User row
Parse.Cloud.define(
  "changeMemberRole",
  async (request) => {
    //params come from Parse.Cloud.run in familyService.js, request.user is the logged in user who asks
    const { memberId, role } = request.params;
    const requester = request.user;

    if (!ROLES.includes(role)) {
      throw new Parse.Error(Parse.Error.INVALID_VALUE, "Unknown role");
    }
    //checked here on the server too, the page only hides the menu for children
    if (requester.get("role") !== "parent") {
      throw new Parse.Error(
        Parse.Error.OPERATION_FORBIDDEN,
        "Only parents can change roles",
      );
    }

    const family = requester.get("family");
    if (!family) {
      throw new Parse.Error(
        Parse.Error.OBJECT_NOT_FOUND,
        "You are not in a family",
      );
    }

    //master key, because _User rows of other users are private
    const member = await new Parse.Query(Parse.User).get(memberId, {
      useMasterKey: true,
    });
    //the member must be in the same family as the parent who asks
    if (!member.get("family") || member.get("family").id !== family.id) {
      throw new Parse.Error(
        Parse.Error.OPERATION_FORBIDDEN,
        "This person is not in your family",
      );
    }

    //a family always needs at least one parent, otherwise nobody can edit the meal plan
    if (member.get("role") === "parent" && role === "child") {
      const parentCount = await new Parse.Query(Parse.User)
        .equalTo("family", family)
        .equalTo("role", "parent")
        .count({ useMasterKey: true });
      if (parentCount <= 1) {
        throw new Parse.Error(
          Parse.Error.OPERATION_FORBIDDEN,
          "The family needs at least one parent",
        );
      }
    }

    //everything is ok, so the role is saved (master key again, because it is not our own row)
    member.set("role", role);
    await member.save(null, { useMasterKey: true });

    //the page uses this to update the member in its list
    return { id: member.id, role };
  },
  { requireUser: true },
);
