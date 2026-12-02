import Parse from "./parse.js";

const Family = Parse.Object.extend("Family");

function toFamily(family) {
  return {
    id: family.id,
    familyName: family.get("familyName"),
    inviteCode: family.get("inviteCode"),
  };
}

//Cloud Code (back4app/cloud/main.js) has saved a new family and role on the user's row on the server.
//fetch gets them into the user Parse remembers in the browser, which getCurrentUser reads
async function refreshCurrentUser() {
  await Parse.User.current().fetch();
}

//the browser is not allowed to set "family" on a user, so the family is created
//and the user is made a parent by the Cloud Code function createFamily (back4app/cloud/main.js)
export async function createFamily(familyName) {
  const family = await Parse.Cloud.run("createFamily", { familyName });
  await refreshCurrentUser();
  return family;
}

//the Family row has an ACL for the family's role (set in Cloud Code), so users can only get their own family
export async function fetchFamily(familyId) {
  const family = await new Parse.Query(Family).get(familyId);
  return toFamily(family);
}

//_User rows are private, so we cannot query other users from the browser.
//The Cloud Code function getFamilyMembers (back4app/cloud/main.js) finds the logged in user's family members on the server
export function fetchFamilyMembers() {
  return Parse.Cloud.run("getFamilyMembers");
}

//a user can only save their own _User row, so this only changes the logged in user's role
export async function changeOwnRole(role) {
  const user = Parse.User.current();
  user.set("role", role);
  await user.save();
}

//a parent changes the role of another member. This runs in Cloud Code (back4app/cloud/main.js),
//because the browser can only save the logged in user's own _User row
export function changeMemberRole(memberId, role) {
  return Parse.Cloud.run("changeMemberRole", { memberId, role });
}

//the invite code and the limit of 20 members are checked in the Cloud Code function joinFamily (back4app/cloud/main.js)
export async function joinFamily(inviteCode) {
  const family = await Parse.Cloud.run("joinFamily", { inviteCode });
  await refreshCurrentUser();
  return family;
}
