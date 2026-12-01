import { NavLink, useLocation } from "react-router";
import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Paper,
} from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import RestaurantMenuIcon from "@mui/icons-material/RestaurantMenu";
import PeopleIcon from "@mui/icons-material/People";

// Same icons as in the Figma wireframe (icon/home, icon/cart, icon/dish, icon/group)
const links = [
  { label: "Meal Plan", path: "/mealplan", Icon: HomeIcon },
  { label: "Shopping List", path: "/shopping", Icon: ShoppingCartIcon },
  { label: "Dishes", path: "/dishes", Icon: RestaurantMenuIcon },
  { label: "My Family", path: "/family-management", Icon: PeopleIcon },
];

// The icon sits in a pill that gets a light green background when the link is active
function NavIcon({ Icon }) {
  return (
    <Box
      className="nav-icon-pill"
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 56,
        height: 28,
        mb: 0.5,
        borderRadius: 999,
        transition: "background-color 150ms",
      }}
    >
      <Icon />
    </Box>
  );
}

export default function NavBar() {
  // The current path decides which link is highlighted.
  const { pathname } = useLocation();

  return (
    <Paper
      component="nav"
      elevation={3}
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        // Mobile first: bottom on small screens, top from MUI's "md" and up.
        bottom: { xs: 0, md: "auto" },
        top: { xs: "auto", md: 0 },
        zIndex: "appBar",
      }}
    >
      <BottomNavigation value={pathname} showLabels sx={{ height: 64 }}>
        {links.map((link) => (
          <BottomNavigationAction
            key={link.path}
            label={link.label}
            value={link.path}
            icon={<NavIcon Icon={link.Icon} />}
            component={NavLink}
            to={link.path}
            sx={{
              color: "text.secondary",
              "&.Mui-selected": { color: "primary.dark" },
              "&.Mui-selected .nav-icon-pill": { bgcolor: "primary.light" },
              "& .MuiBottomNavigationAction-label.Mui-selected": {
                fontSize: "0.75rem",
                fontWeight: 700,
              },
            }}
          />
        ))}
      </BottomNavigation>
    </Paper>
  );
}
