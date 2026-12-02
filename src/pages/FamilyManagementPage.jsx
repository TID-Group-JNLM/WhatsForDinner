import { useEffect, useState } from "react";
import { Alert, Stack, Typography } from "@mui/material";
import LogOutButton from "../components/LogOutButton.jsx";
import MyRole from "../components/FamilyManagement/MyRole.jsx";
import FamilyMemberList from "../components/FamilyManagement/FamilyMemberList.jsx";
import InviteCode from "../components/FamilyManagement/InviteCode.jsx";
import { getCurrentUser } from "../services/authService.js";
import {
  changeMemberRole,
  fetchFamily,
  fetchFamilyMembers,
} from "../services/familyService.js";

// My Family tab
export default function FamilyManagementPage() {
  //RequireLogin in App.jsx makes sure there is a user with a family here
  const { id: myId, familyId } = getCurrentUser();

  const [family, setFamily] = useState(null);
  const [members, setMembers] = useState([]);
  const [status, setStatus] = useState("loading");
  //message from the server when a role could not be changed (e.g. the last parent)
  const [roleError, setRoleError] = useState("");

  //family and members are loaded at the same time
  useEffect(() => {
    Promise.all([fetchFamily(familyId), fetchFamilyMembers()])
      .then(([familyResult, membersResult]) => {
        setFamily(familyResult);
        setMembers(membersResult);
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
  }, [familyId]);

  //keeps the list on the page in sync after a role was changed
  function updateRole(memberId, role) {
    //the function form of setMembers always uses the newest list
    setMembers((current) =>
      current.map((member) =>
        member.id === memberId ? { ...member, role } : member,
      ),
    );
  }

  //a parent changes the role of another member (checked again in Cloud Code)
  async function handleMemberRoleChange(memberId, role) {
    setRoleError("");
    try {
      //the page is only updated after the server has saved the new role
      await changeMemberRole(memberId, role);
      updateRole(memberId, role);
    } catch (error) {
      setRoleError(error.message);
    }
  }

  if (status === "loading") return <p>Loading family...</p>;
  if (status === "failed")
    return <p>Could not load the family. Try reloading the page.</p>;

  const me = members.find((member) => member.id === myId);
  //should not happen, since getFamilyMembers always includes the logged in user
  if (!me) return <p>Could not load the family members.</p>;

  //the logged in user is always in members, so more than 1 means someone else has joined
  const hasOtherMembers = members.length > 1;

  return (
    <Stack spacing={3}>
      <Typography variant="h5" component="h1">
        {family.familyName}
      </Typography>
      {/* the card for the logged in user, then everyone grouped by role, then the invite code */}
      <MyRole me={me} onRoleChange={(role) => updateRole(myId, role)} />
      {roleError && (
        <Alert severity="error" onClose={() => setRoleError("")}>
          {roleError}
        </Alert>
      )}
      <FamilyMemberList
        members={members}
        myId={myId}
        //only parents can change the role of others, children only see the avatars
        canChangeRoles={me.role === "parent"}
        onChangeRole={handleMemberRoleChange}
      />
      {!hasOtherMembers && (
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          No other members yet. Share the invite code to add them.
        </Typography>
      )}
      <InviteCode code={family.inviteCode} />
      {/* the only place to log out for now, since the nav bar has no menu */}
      <LogOutButton />
    </Stack>
  );
}
