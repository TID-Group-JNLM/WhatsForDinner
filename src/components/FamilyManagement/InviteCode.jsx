import { useState } from "react";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

//shows the invite code in a light green box, like the "Invite a member" wireframe
export default function InviteCode({ code }) {
  //true after the code was copied, so the button can say "Copied!"
  const [copied, setCopied] = useState(false);

  //copies the code to the clipboard, so it can be pasted in a message to the family
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      //the clipboard is not available (e.g. not https), the code is still visible
      setCopied(false);
    }
  }

  return (
    <Paper variant="outlined" component="section" sx={{ p: 2 }}>
      <Stack spacing={1.5}>
        <Typography variant="h6" component="h2">
          Invite a member
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Anyone who joins with this code is added as a Child.
        </Typography>
        <Box
          sx={{
            bgcolor: "primary.light",
            borderRadius: 1,
            py: 2,
            textAlign: "center",
          }}
        >
          {/* monospace and extra spacing make each character easy to read and type */}
          <Typography
            sx={{
              fontFamily: "monospace",
              fontSize: "1.75rem",
              letterSpacing: "0.2em",
              color: "primary.dark",
            }}
          >
            {code}
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<ContentCopyIcon />}
          onClick={handleCopy}
        >
          {copied ? "Copied!" : "Copy code"}
        </Button>
      </Stack>
    </Paper>
  );
}
