import { useEffect, useState } from "react";
import { Stack, Typography } from "@mui/material";
import LogOutButton from "../components/LogOutButton.jsx";
import MyRole from "../components/FamilyManagement/MyRole.jsx";
import FamilyMemberList from "../components/FamilyManagement/FamilyMemberList.jsx";
import InviteCode from "../components/FamilyManagement/InviteCode.jsx";
import { getCurrentUser } from "../services/authService.js";
import {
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

  //keeps the list on the page in sync after the user changed their own role
  function handleRoleChange(role) {
    setMembers(
      members.map((member) =>
        member.id === myId ? { ...member, role } : member,
      ),
    );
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
      <MyRole me={me} onRoleChange={handleRoleChange} />
      <FamilyMemberList members={members} myId={myId} />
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
