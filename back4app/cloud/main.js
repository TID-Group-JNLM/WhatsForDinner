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

//the most members one family can have
const MAX_FAMILY_MEMBERS = 20;

//only send what the page needs
function toFamily(family) {
  return {
    id: family.id,
    familyName: family.get("familyName"),
    inviteCode: family.get("inviteCode"),
  };
}

// O, 0, I and 1 are left out because they are easy to mix up when typing the code
function createInviteCode() {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length);
    code += characters[randomIndex];
  }
  return code;
}

function findFamilyByInviteCode(inviteCode) {
  return new Parse.Query("Family")
    .equalTo("inviteCode", inviteCode)
    .first({ useMasterKey: true });
}

//Parse cannot make a field unique, so we check it ourselves
async function createUniqueInviteCode() {
  let code = createInviteCode();
  while (await findFamilyByInviteCode(code)) {
    code = createInviteCode();
  }
  return code;
}

//a user can only be in one family
function checkHasNoFamily(user) {
  if (user.get("family")) {
    throw new Parse.Error(
      Parse.Error.OPERATION_FORBIDDEN,
      "You are already in a family",
    );
  }
}

//every family has its own Parse role, and all members of the family are in it.
//The family's rows get an ACL that only lets this role read and write them, so other families cannot see them
function familyRoleName(familyId) {
  return `Family-${familyId}`;
}

//read and write for the family's role, nobody else (new Parse.ACL() starts with no public access)
function familyAcl(familyId) {
  const acl = new Parse.ACL();
  acl.setRoleReadAccess(familyRoleName(familyId), true);
  acl.setRoleWriteAccess(familyRoleName(familyId), true);
  return acl;
}

//adds the user to the family's role, and creates the role the first time
async function addToFamilyRole(familyId, user) {
  const roleName = familyRoleName(familyId);
  let role = await new Parse.Query(Parse.Role)
    .equalTo("name", roleName)
    .first({ useMasterKey: true });
  if (!role) {
    //the role itself gets an empty ACL, so only Cloud Code (master key) can change who is in it
    role = new Parse.Role(roleName, new Parse.ACL());
  }
  role.getUsers().add(user);
  await role.save(null, { useMasterKey: true });
}

//creates a new family and makes the logged in user its first parent
//it runs here and not in the browser, because the browser is not allowed to set "family" on a user (see beforeSave below)
Parse.Cloud.define(
  "createFamily",
  async (request) => {
    const user = request.user;
    checkHasNoFamily(user);

    const { familyName } = request.params;
    if (typeof familyName !== "string" || familyName.trim() === "") {
      throw new Parse.Error(
        Parse.Error.INVALID_VALUE,
        "The family needs a name",
      );
    }

    const family = new Parse.Object("Family");
    family.set("familyName", familyName);
    family.set("inviteCode", await createUniqueInviteCode());
    await family.save(null, { useMasterKey: true });

    //the family needs its id before the role and the ACL can be made, so it is saved twice
    await addToFamilyRole(family.id, user);
    family.setACL(familyAcl(family.id));
    await family.save(null, { useMasterKey: true });

    //master key, so the beforeSave below lets the family be set
    user.set("family", family);
    user.set("role", "parent");
    await user.save(null, { useMasterKey: true });

    return toFamily(family);
  },
  { requireUser: true },
);

//adds the logged in user to the family with that invite code, as a child
//the invite code is checked here on the server, so nobody can join a family without it
Parse.Cloud.define(
  "joinFamily",
  async (request) => {
    const user = request.user;
    checkHasNoFamily(user);

    const { inviteCode } = request.params;
    const family =
      typeof inviteCode === "string"
        ? await findFamilyByInviteCode(inviteCode)
        : undefined;
    if (!family) {
      throw new Parse.Error(
        Parse.Error.OBJECT_NOT_FOUND,
        "No family with that invite code",
      );
    }

    //master key, because _User rows of other users are private
    const memberCount = await new Parse.Query(Parse.User)
      .equalTo("family", family)
      .count({ useMasterKey: true });
    if (memberCount >= MAX_FAMILY_MEMBERS) {
      throw new Parse.Error(
        Parse.Error.OPERATION_FORBIDDEN,
        `This family is full. A family can have at most ${MAX_FAMILY_MEMBERS} members`,
      );
    }

    //gives the new member access to the family's rows
    await addToFamilyRole(family.id, user);

    //master key, so the beforeSave below lets the family be set
    user.set("family", family);
    user.set("role", "child");
    await user.save(null, { useMasterKey: true });

    return toFamily(family);
  },
  { requireUser: true },
);

//runs before every save of a _User row, also the ones the browser makes
//the browser may not change "family" itself, otherwise a user could save any family id
//on their own row and join that family without the invite code.
//createFamily and joinFamily above use the master key, so request.master is true for them.
//We compare the family before and after the save. dirty("family") can't be used,
//because Parse says every field is changed on a new user, so it blocked every sign-up
Parse.Cloud.beforeSave(Parse.User, (request) => {
  if (request.master) return;
  const familyBefore = request.original?.get("family")?.id;
  const familyAfter = request.object.get("family")?.id;
  if (familyBefore !== familyAfter) {
    throw new Parse.Error(
      Parse.Error.OPERATION_FORBIDDEN,
      "Use createFamily or joinFamily to set the family",
    );
  }
});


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

//---- Each family can only see and change its own rows ----

//the tables with family data, and the field that leads to the family.
//Most rows point to the family themselves. DishIngredient and ShoppingListItem
//belong to the family through their dish or shopping list
const FAMILY_TABLES = {
  Dish: "family",
  MealPlanEntry: "family",
  DishSuggestion: "family",
  ShoppingList: "family",
  DishIngredient: "dish",
  ShoppingListItem: "shoppingList",
};

//finds the family a row belongs to, or undefined if it has none
async function familyOf(row) {
  const field = FAMILY_TABLES[row.className];
  const pointer = row.get(field);
  if (!pointer || field === "family") return pointer;
  try {
    //the dish or shopping list is fetched with the master key to read its family
    await pointer.fetch({ useMasterKey: true });
    return pointer.get("family");
  } catch {
    //the dish or shopping list was deleted
    return undefined;
  }
}

//runs before every save in the family tables, also the ones the browser makes.
//It sets the ACL here on the server, so the browser cannot leave it out or make a row public,
//and it stops a user from saving rows into another family
async function protectFamilyRow(request) {
  const { object, master, user } = request;
  const family = await familyOf(object);

  if (!family) {
    //the team sometimes edits rows in the dashboard (master key), those are left as they are
    if (master) return;
    throw new Parse.Error(
      Parse.Error.INVALID_VALUE,
      "The row must belong to a family",
    );
  }

  if (!master) {
    const userFamily = user && user.get("family");
    if (!userFamily || userFamily.id !== family.id) {
      throw new Parse.Error(
        Parse.Error.OPERATION_FORBIDDEN,
        "You can only change your own family's data",
      );
    }
  }

  object.setACL(familyAcl(family.id));
}

for (const tableName of Object.keys(FAMILY_TABLES)) {
  Parse.Cloud.beforeSave(tableName, protectFamilyRow);
}

//one-time job for the rows that were made before the family roles existed.
//It puts every user in their family's role and gives every family row the family's ACL.
//Run it from the Back4App dashboard (Cloud Code Jobs). It is safe to run more than once
Parse.Cloud.job("migrateFamilyAccess", async (request) => {
  const { message } = request;

  let userCount = 0;
  await new Parse.Query(Parse.User).exists("family").each(
    async (user) => {
      await addToFamilyRole(user.get("family").id, user);
      userCount++;
    },
    { useMasterKey: true },
  );
  message(`Added ${userCount} users to their family role`);

  await new Parse.Query("Family").each(
    async (family) => {
      family.setACL(familyAcl(family.id));
      await family.save(null, { useMasterKey: true });
    },
    { useMasterKey: true },
  );

  //rows without a family are left public and counted, so the team can look at them in the dashboard
  const withoutFamily = {};
  for (const tableName of Object.keys(FAMILY_TABLES)) {
    withoutFamily[tableName] = 0;
    await new Parse.Query(tableName).each(
      async (row) => {
        const family = await familyOf(row);
        if (!family) {
          withoutFamily[tableName]++;
          return;
        }
        row.setACL(familyAcl(family.id));
        await row.save(null, { useMasterKey: true });
      },
      { useMasterKey: true },
    );
    message(`Done with ${tableName}`);
  }

  return `Done. Rows without a family (still public): ${JSON.stringify(withoutFamily)}`;
});
