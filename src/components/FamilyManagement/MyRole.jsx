import { useState } from "react";
import {
  Alert,
  FormControl,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import { changeOwnRole } from "../../services/familyService.js";
import MemberAvatar from "./MemberAvatar.jsx";

//shows who is logged in and lets them change their own role
//the role is saved as soon as a new one is picked
export default function MyRole({ me, onRoleChange }) {
  const [error, setError] = useState("");

  async function handleChange(event) {
    const role = event.target.value;
    setError("");
    try {
      await changeOwnRole(role);
      onRoleChange(role);
    } catch (roleError) {
      setError(roleError.message);
    }
  }

  //a card with the avatar, the name and a dropdown with the role
  return (
    <Paper variant="outlined" component="section" sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <MemberAvatar name={me.name} role={me.role} size={48} />
        {/* flexGrow pushes the dropdown to the right, minWidth 0 lets a long name be cut with "..." */}
        <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" noWrap>
            {me.name}
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            You
          </Typography>
        </Stack>
        <FormControl size="small">
          <Select
            id="my-role"
            value={me.role}
            onChange={handleChange}
            //there is no visible label, so the aria-label tells screen readers what the dropdown is for
            inputProps={{ "aria-label": "Your role" }}
          >
            {/* the values are the roles saved in Back4App, the text is what the user sees */}
            <MenuItem value="parent">Parent</MenuItem>
            <MenuItem value="child">Child</MenuItem>
          </Select>
        </FormControl>
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
    </Paper>
  );
}
