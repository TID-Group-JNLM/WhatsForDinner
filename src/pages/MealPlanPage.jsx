import { useState, useEffect } from "react";
import {
  loadMealPlan,
  removeDishFromMealPlan,
  addDishToMealPlan,
} from "../services/mealPlanService.js";
import { getCurrentUser } from "../services/authService.js";
import { fetchDishes } from "../services/dishService.js";
import { fetchFamilyMembers } from "../services/familyService.js";
import MealPlanDay from "../components/MealPlan/MealPlanDay.jsx";
import WeekNavigation from "../components/MealPlan/WeekNavigation.jsx";
import {
  loadSuggestions,
  removeSuggestion,
  suggestDish,
} from "../services/suggestionService.js";
import { isSameDay } from "../utilities/dates.js";
import { useWeek } from "../hooks/useWeek.js";
import { Typography, Stack } from "@mui/material";

// The meal plan is shared by the whole family. We fetch it again this often,
// so dishes and suggestions added by the others show up without reloading the page
const RELOAD_EVERY_MS = 5000;

function findName(members, userId) {
  const member = members.find((each) => each.id === userId);
  //not found if the child has left the family after suggesting
  return member ? member.name : null;
}

export default function MealPlanPage() {
  //RequireLogin in App.jsx makes sure there is a user with a family here
  const { familyId, role } = getCurrentUser();
  //Hiding buttons from children is only for usability
  //Who may change the plan must still be enforced on the server
  const isParent = role === "parent";

  const { weekStart, days, showPreviousWeek, showNextWeek } = useWeek();

  const [mealPlan, setMealPlan] = useState([]);
  const [status, setStatus] = useState("loading");
  const [dishes, setDishes] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [members, setMembers] = useState([]);

  // Suggestions belong to the week like the meal plan, so they load together
  useEffect(() => {
    // Set to true when the week changes or the user leaves the page,
    // so an answer for the old week that arrives later is thrown away
    let stopped = false;

    async function load() {
      setStatus("loading");
      try {
        const [plan, weekSuggestions] = await Promise.all([
          loadMealPlan(weekStart, familyId),
          loadSuggestions(weekStart, familyId),
        ]);
        if (stopped) return;
        setMealPlan(plan);
        setSuggestions(weekSuggestions);
        setStatus("ready");
      } catch (error) {
        if (stopped) return;
        console.error(error);
        setStatus("failed");
      }
    }
    load();

    // Only reload while the page is visible, and right away when the user comes back to the app.
    // A failed reload is ignored: the plan on screen is kept and the next reload tries again.
    // Unlike the shopping list, there is no guard against a reload that overlaps a save here:
    // we wait for the server before showing a change and changes are rare,
    // so at worst an old state is shown until the next reload fixes it
    async function reloadIfVisible() {
      if (document.visibilityState !== "visible") return;
      try {
        const [plan, weekSuggestions] = await Promise.all([
          loadMealPlan(weekStart, familyId),
          loadSuggestions(weekStart, familyId),
        ]);
        if (stopped) return;
        setMealPlan(plan);
        setSuggestions(weekSuggestions);
      } catch (error) {
        console.error(error);
      }
    }
    const intervalId = setInterval(reloadIfVisible, RELOAD_EVERY_MS);
    document.addEventListener("visibilitychange", reloadIfVisible);

    // Runs when the week changes or the user leaves the page, so we stop reloading the old week
    return () => {
      stopped = true;
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", reloadIfVisible);
    };
  }, [weekStart, familyId]);

  // Separate from the week's data: dishes don't change when the week changes.
  // It doesn't touch status, so a slow or failed dish list can't hide the meal plan.
  useEffect(() => {
    async function loadDishes() {
      try {
        setDishes(await fetchDishes(familyId));
      } catch (error) {
        console.error(error);
      }
    }
    loadDishes();
  }, [familyId]);

  // Only used for the names on suggestions, so like the dishes it can't hide the meal plan
  useEffect(() => {
    async function loadMembers() {
      try {
        setMembers(await fetchFamilyMembers());
      } catch (error) {
        console.error(error);
      }
    }
    loadMembers();
  }, [familyId]);

  // The setters get a function, so they always change the newest list,
  // even if a reload replaced it while we were waiting for the server
  async function handleAdd(dishId, day) {
    try {
      const newEntry = await addDishToMealPlan(dishId, day);
      setMealPlan((plan) => [...plan, newEntry]);
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleRemove(entryId) {
    try {
      await removeDishFromMealPlan(entryId);
      setMealPlan((plan) => plan.filter((each) => each.id !== entryId));
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleDismiss(suggestionId) {
    try {
      await removeSuggestion(suggestionId);
      setSuggestions((list) => list.filter((each) => each.id !== suggestionId));
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleAccept(suggestion) {
    try {
      // Add first, delete after: if adding fails (e.g. already planned), the suggestion is kept
      const newEntry = await addDishToMealPlan(
        suggestion.dish.id,
        suggestion.date,
      );
      await removeSuggestion(suggestion.id);
      setMealPlan((plan) => [...plan, newEntry]);
      setSuggestions((list) =>
        list.filter((each) => each.id !== suggestion.id),
      );
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleSuggest(dishId, day) {
    try {
      const newSuggestion = await suggestDish(dishId, day);
      setSuggestions((list) => [...list, newSuggestion]);
    } catch (error) {
      alert(error.message);
    }
  }

  if (status === "loading") return <p>Loading your meal plan...</p>;
  if (status === "failed") return <p>Could not reach the server. Try again</p>;

  return (
    <Stack spacing={2}>
      <Typography variant="h5" component="h1">
        Meal plan
      </Typography>
      <WeekNavigation
        weekStart={days[0]}
        weekEnd={days[6]}
        onPrevious={showPreviousWeek}
        onNext={showNextWeek}
      />
      {days.map((day) => {
        const dayEntries = mealPlan.filter((entry) =>
          isSameDay(entry.date, day),
        );
        const daySuggestions = suggestions
          .filter((suggestion) => isSameDay(suggestion.date, day))
          .map((suggestion) => ({
            ...suggestion,
            suggestedBy: findName(members, suggestion.userId),
          }));
        return (
          <MealPlanDay
            key={day.getTime()}
            day={day}
            entries={dayEntries}
            dishes={dishes}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onDismissSuggestion={handleDismiss}
            onAcceptSuggestion={handleAccept}
            suggestions={daySuggestions}
            onSuggest={handleSuggest}
            isParent={isParent}
          />
        );
      })}
    </Stack>
  );
}
