import { Avatar } from "@mui/material";

//round avatar with the first letter of the name
//parents are light green and children are yellow, like in the Figma wireframe
export default function MemberAvatar({ name, role, size = 64 }) {
  const isParent = role === "parent";

  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: size / 3,
        bgcolor: isParent ? "primary.light" : "secondary.main",
        color: isParent ? "primary.dark" : "text.primary",
      }}
    >
      {name ? name.charAt(0).toUpperCase() : "?"}
    </Avatar>
  );
}
