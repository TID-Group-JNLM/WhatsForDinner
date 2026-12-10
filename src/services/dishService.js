import Parse from "./parse.js";

const Dish = Parse.Object.extend("Dish");
const Family = Parse.Object.extend("Family");
const DishIngredient = Parse.Object.extend("DishIngredient");
const Ingredient = Parse.Object.extend("Ingredient");

function toDish(parseObject) {
  const file = parseObject.get("image");
  return {
    id: parseObject.id,
    name: parseObject.get("dishName"),
    imageUrl: file ? file.url() : null,
    recipe: parseObject.get("recipe"),
  };
}

function toDishIngredient(dishIngredient) {
  const ingredient = dishIngredient.get("ingredient");
  return {
    id: dishIngredient.id,
    dishId: dishIngredient.get("dish").id,
    name: ingredient.get("ingredientName"),
    ingredientId: ingredient.id,
    unit: ingredient.get("ingredientUnit"),
    amount: dishIngredient.get("amount"),
  };
}

function toIngredient(parseObject) {
  return {
    id: parseObject.id,
    name: parseObject.get("ingredientName"),
  };
}

export async function fetchDishes(familyId) {
  const familyPointer = Family.createWithoutData(familyId);
  const query = new Parse.Query(Dish);
  query.equalTo("family", familyPointer);
  query.ascending("dishName");
  const results = await query.find();

  return results.map(toDish);
}

export async function fetchDish(dishId) {
  const dish = await new Parse.Query(Dish).get(dishId);
  return toDish(dish);
}

export function fetchIngredientsForDish(dishId) {
  return fetchIngredientsForDishes([dishId]);
}

//one request for the ingredients of many dishes, instead of one request per dish (the N+1 problem)

export async function fetchIngredientsForDishes(dishIds) {
  const dishes = dishIds.map((dishId) => Dish.createWithoutData(dishId));
  const query = new Parse.Query(DishIngredient);
  //finds the rows whose dish is one of the given dishes
  query.containedIn("dish", dishes);
  //brings the ingredient (name, unit) along in the same answer, instead of a request per row
  query.include("ingredient");
  //Parse returns at most 100 rows unless we ask for more, and many dishes can have more ingredients than that (edge case id say)
  query.limit(1000);
  const results = await query.find();
  return results.map(toDishIngredient);
}

export async function fetchIngredients() {
  const query = new Parse.Query(Ingredient);
  query.ascending("ingredientName");
  const results = await query.find();
  return results.map(toIngredient);
}

export async function fetchDishIdsWithIngredient(ingredientId) {
  const query = new Parse.Query(DishIngredient);
  query.equalTo("ingredient", Ingredient.createWithoutData(ingredientId));
  const results = await query.find();
  return results.map((row) => row.get("dish").id);
}

export async function fetchDishIdsWithAllIngredients(ingredientIds) {
  let matching = null;
  const dishIdLists = await Promise.all(
    ingredientIds.map((ingredientId) =>
      fetchDishIdsWithIngredient(ingredientId),
    ),
  );
  for (const dishIds of dishIdLists) {
    matching =
      matching === null
        ? dishIds
        : matching.filter((dishId) => dishIds.includes(dishId));
  }
  return matching;
}
