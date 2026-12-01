import { useState } from "react";
import {
  ButtonBase,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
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

const roleOptions = [
  { value: "parent", label: "Parent" },
  { value: "child", label: "Child" },
];

function MemberInfo({ member, isMe }) {
  return (
    <>
      <MemberAvatar name={member.name} role={member.role} />
      <Typography
        variant="body2"
        noWrap
        sx={{ maxWidth: "100%", textAlign: "center" }}
      >
        {isMe ? "You" : member.name}
      </Typography>
    </>
  );
}

//shows everyone in the family, grouped by role (the logged in user is shown as "You")
//parents can click another member to change their role, children can only look
export default function FamilyMemberList({
  members,
  myId,
  canChangeRoles,
  onChangeRole,
}) {
  //the member whose menu is open, and the avatar the menu is attached to
  const [menuMember, setMenuMember] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);

  function openMenu(event, member) {
    setMenuAnchor(event.currentTarget);
    setMenuMember(member);
  }

  function closeMenu() {
    setMenuAnchor(null);
    setMenuMember(null);
  }

  function handlePick(role) {
    const member = menuMember;
    closeMenu();
    if (role !== member.role) onChangeRole(member.id, role);
  }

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
              sx={{
                flexWrap: "wrap",
                gap: 2,
                listStyle: "none",
                p: 0,
                m: 0,
                pt: 1,
              }}
            >
              {groupMembers.map((member) => {
                const isMe = member.id === myId;
                //your own role is changed in the card at the top of the page
                const isClickable = canChangeRoles && !isMe;

                return (
                  <Stack
                    key={member.id}
                    component="li"
                    //same width as the avatar, so long names are cut instead of moving the others
                    sx={{ alignItems: "center", width: 64 }}
                  >
                    {isClickable ? (
                      <ButtonBase
                        onClick={(event) => openMenu(event, member)}
                        aria-label={`Change role of ${member.name}`}
                        aria-haspopup="menu"
                        sx={{
                          flexDirection: "column",
                          gap: 0.75,
                          width: "100%",
                          borderRadius: 1,
                          p: 0.5,
                          m: -0.5,
                        }}
                      >
                        <MemberInfo member={member} isMe={isMe} />
                      </ButtonBase>
                    ) : (
                      <Stack spacing={0.75} sx={{ alignItems: "center", width: "100%" }}>
                        <MemberInfo member={member} isMe={isMe} />
                      </Stack>
                    )}
                  </Stack>
                );
              })}
            </Stack>
          </Stack>
        );
      })}

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={closeMenu}>
        {menuMember && (
          <Typography
            variant="subtitle2"
            sx={{ px: 2, py: 1, color: "text.secondary" }}
          >
            Role of {menuMember.name}
          </Typography>
        )}
        {roleOptions.map((option) => {
          const isCurrent = menuMember?.role === option.value;
          return (
            <MenuItem
              key={option.value}
              selected={isCurrent}
              onClick={() => handlePick(option.value)}
            >
              <ListItemIcon>{isCurrent && <CheckIcon fontSize="small" />}</ListItemIcon>
              <ListItemText>{option.label}</ListItemText>
            </MenuItem>
          );
        })}
      </Menu>
    </Stack>
  );
}
