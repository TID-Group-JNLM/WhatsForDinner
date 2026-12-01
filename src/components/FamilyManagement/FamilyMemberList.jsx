import { Stack, Typography } from "@mui/material";
import MemberAvatar from "./MemberAvatar.jsx";

//the two groups on the page, in this order. role must match the role saved in Back4App
const groups = [
  {
    role: "parent",
    title: "Parents",
    description: "Can edit the meal plan and shopping list",
  },
  {
    role: "child",
    title: "Children",
    description: "Can suggest meals for parents to approve",
  },
];

//shows everyone in the family, grouped by role (the logged in user is shown as "You")
export default function FamilyMemberList({ members, myId }) {
  return (
    <Stack spacing={3}>
      {groups.map((group) => {
        const groupMembers = members.filter(
          (member) => member.role === group.role,
        );
        //a group without members is not shown at all
        if (groupMembers.length === 0) return null;

        return (
          <Stack key={group.role} component="section" spacing={1}>
            <Typography variant="h6" component="h2">
              {group.title}
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {group.description}
            </Typography>
            {/* a list of avatars next to each other, they go to a new line when there is no more room */}
            <Stack
              component="ul"
              direction="row"
              useFlexGap
              sx={{ flexWrap: "wrap", gap: 2, listStyle: "none", p: 0, m: 0, pt: 1 }}
            >
              {groupMembers.map((member) => (
                <Stack
                  key={member.id}
                  component="li"
                  spacing={0.75}
                  //same width as the avatar, so long names are cut instead of moving the others
                  sx={{ alignItems: "center", width: 64 }}
                >
                  <MemberAvatar name={member.name} role={member.role} />
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{ maxWidth: "100%", textAlign: "center" }}
                  >
                    {member.id === myId ? "You" : member.name}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Stack>
        );
      })}
    </Stack>
  );
}
