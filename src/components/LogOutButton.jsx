import { useState } from "react";
import { Navigate } from "react-router";
import { Alert, Button } from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import { logOut } from "../services/authService.js";

export default function LogOutButton() {
  const [isLoggedOut, setIsLoggedOut] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    setError("");
    try {
      await logOut();
      setIsLoggedOut(true);
    } catch (logOutError) {
      setError(logOutError.message);
    }
  }

  if (isLoggedOut) return <Navigate to="/" />;

  return (
    <>
      <Button
        variant="outlined"
        color="error"
        startIcon={<LogoutIcon />}
        onClick={handleClick}
        fullWidth
      >
        Log out
      </Button>
      {error && <Alert severity="error">{error}</Alert>}
    </>
  );
}
