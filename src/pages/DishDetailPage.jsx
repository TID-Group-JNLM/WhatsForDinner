import { useLocation, useNavigate, useParams } from "react-router";
import { fetchDish, fetchIngredientsForDish } from "../services/dishService";
import { useEffect } from "react";
import { useState } from "react";
import {
  Stack,
  Typography,
  Box,
  List,
  ListItem,
  IconButton,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ImageIcon from "@mui/icons-material/Image";

// Round white button in the top left corner of the image, like in the Figma wireframe
function BackButton() {
  const navigate = useNavigate();
  const location = useLocation();

  // "default" means the dish page was opened directly (no earlier page in the app),
  // so going back would leave the app. Then we go to the dish list instead.
  function handleClick() {
    if (location.key === "default") {
      navigate("/dishes");
    } else {
      navigate(-1);
    }
  }

  //aria-label because the button only has an icon, so screen readers need a text
  //position absolute places it on top of the image (the parent Box is relative)
  return (
    <IconButton
      aria-label="Go back"
      onClick={handleClick}
      sx={{
        position: "absolute",
        top: 16,
        left: 16,
        bgcolor: "background.paper",
        boxShadow: 1,
        //a light grey on hover, so the white button still shows feedback
        "&:hover": { bgcolor: "grey.100" },
      }}
    >
      <ArrowBackIcon />
    </IconButton>
  );
}

export default function DishDetailPage() {
  const { dishId } = useParams();
  const [dish, setDish] = useState(null);
  const [status, setStatus] = useState("loading");
  const [ingredients, setIngredients] = useState([]);

  useEffect(() => {
    async function load() {
      try {
        setDish(await fetchDish(dishId));
        setIngredients(await fetchIngredientsForDish(dishId));
        setStatus("ready");
      } catch (error) {
        console.error(error);
        setStatus("failed");
      }
    }
    load();
  }, [dishId]);

  if (status === "loading") return <p>Loading ...</p>;
  if (status === "failed") return <p>Could not load the dish.</p>;

  return (
    <Stack spacing={3}>
      {/* The back button sits on top of the image, so the image box is relative */}
      <Box sx={{ position: "relative" }}>
        {dish.imageUrl ? (
          <Box
            component="img"
            src={dish.imageUrl}
            alt=""
            sx={{
              //display block removes the small gap under inline images
              display: "block",
              width: "100%",
              aspectRatio: "4 / 3",
              objectFit: "cover",
              borderRadius: 1,
            }}
          />
        ) : (
          // Placeholder when the dish has no image, same as the wireframe
          <Box
            sx={{
              width: "100%",
              aspectRatio: "4 / 3",
              borderRadius: 1,
              bgcolor: "primary.light",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ImageIcon sx={{ fontSize: 48, color: "primary.main" }} />
          </Box>
        )}
        <BackButton />
      </Box>

      <Typography variant="h5" component="h1">
        {dish.name}
      </Typography>

      <Stack component="section" spacing={1}>
        <Typography variant="h6" component="h2">
          Ingredients
        </Typography>
        <List
          disablePadding
          divider
          disableGutters
          sx={{ justifyContent: "space-between" }}
        >
          {ingredients.map((ingredient) => (
            <ListItem
              key={ingredient.id}
              divider
              disableGutters
              sx={{ justifyContent: "space-between" }}
            >
              <Typography>{ingredient.name}</Typography>
              <Typography sx={{ color: "text.secondary" }}>
                {ingredient.amount} {ingredient.unit}
              </Typography>
            </ListItem>
          ))}
        </List>
      </Stack>

      <Stack component="section" spacing={1}>
        <Typography variant="h6" component="h2">
          Recipe
        </Typography>
        {dish.recipe && (
          <Typography sx={{ whiteSpace: "pre-line" }}>{dish.recipe}</Typography>
        )}
      </Stack>
    </Stack>
  );
}
