import { useEffect } from "react";
import { useState } from "react";
import DishCard from "./DishCard";
import {
  fetchDishes,
  fetchIngredients,
  fetchDishIdsWithAllIngredients,
} from "../services/dishService";
import IngredientFilter from "./IngredientFilter";
import { Box, Stack } from "@mui/material";

export default function DishList({ familyId }) {
  const [dishes, setDishes] = useState([]);
  const [status, setStatus] = useState("loading");
  const [ingredients, setIngredients] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [matchingIds, setMatchingIds] = useState(null);
  const [filterStatus, setFilterStatus] = useState("ready");

  useEffect(() => {
    async function load() {
      try {
        const [dishesToBeSet, ingredientsToBeSet] = await Promise.all([
          fetchDishes(familyId),
          fetchIngredients(),
        ]);
        setDishes(dishesToBeSet);
        setIngredients(ingredientsToBeSet);
        setStatus("ready");
      } catch (error) {
        console.error(error);
        setStatus("failed");
      }
    }
    load();
  }, [familyId]);

  //only fetches. The status is set in handleToggle, when the user picks an ingredient
  useEffect(() => {
    if (selectedIds.length === 0) return;
    //set to true when the ingredients change again, so an answer for an older
    //search that arrives late is thrown away and cannot replace the newer one
    let stopped = false;
    fetchDishIdsWithAllIngredients(selectedIds)
      .then((result) => {
        if (stopped) return;
        setMatchingIds(result);
        setFilterStatus("ready");
      })
      .catch(() => {
        if (!stopped) setFilterStatus("failed");
      });
    return () => {
      stopped = true;
    };
  }, [selectedIds]);

  function handleToggle(id) {
    const newIds = selectedIds.includes(id)
      ? selectedIds.filter((each) => each !== id)
      : [...selectedIds, id];
    setSelectedIds(newIds);
    if (newIds.length === 0) {
      //no filter, so all dishes are shown
      setMatchingIds(null);
      setFilterStatus("ready");
    } else {
      setFilterStatus("loading");
    }
  }

  if (status === "loading") return <p>Loading dishes...</p>;
  if (status === "failed") return <p>Could not load dishes.</p>;
  if (dishes.length === 0) return <p>There are no dishes.</p>;

  const shownDishes =
    matchingIds === null
      ? dishes
      : dishes.filter((dish) => matchingIds.includes(dish.id));

  let content;
  if (filterStatus === "loading") {
    content = <p>Loading...</p>;
  } else if (filterStatus === "failed") {
    content = <p>Could not filter the dishes.</p>;
  } else if (shownDishes.length === 0) {
    content = <p>No dishes contain all of these ingredients.</p>;
  } else {
    content = (
      <Box
        component="ul"
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: 2,
          listStyle: "none",
          p: 0,
          m: 0,
        }}
      >
        {shownDishes.map((dish) => (
          <Stack component="li" key={dish.id}>
            <DishCard dish={dish} />
          </Stack>
        ))}
      </Box>
    );
  }

  return (
    <>
      <IngredientFilter
        ingredients={ingredients}
        selectedIds={selectedIds}
        onToggle={handleToggle}
      />
      {content}
    </>
  );
}
