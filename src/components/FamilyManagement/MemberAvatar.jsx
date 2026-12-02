import { Avatar } from "@mui/material";

//round avatar with the first letter of the name
//parents are light green and children are yellow, like in the Figma wireframe
//size is the width and height in px: 64 in the member list, smaller in the "You" card
export default function MemberAvatar({ name, role, size = 64 }) {
  const isParent = role === "parent";

  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        //the letter grows with the avatar
        fontSize: size / 3,
        bgcolor: isParent ? "primary.light" : "secondary.main",
        color: isParent ? "primary.dark" : "text.primary",
      }}
    >
      {/* "?" if a user has no name saved */}
      {name ? name.charAt(0).toUpperCase() : "?"}
    </Avatar>
  );
}
