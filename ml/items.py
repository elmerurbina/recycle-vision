"""The items the model names, and how each dataset's own labels map to them.

The order is the model's output order. src/content/classMap.json must list the same names.
"""

MATERIAL = {
    "plastic_bottle": "plastic", "plastic_container": "plastic", "plastic_bag": "plastic", "plastic_cup": "plastic",
    "plastic_lid": "plastic", "foam": "plastic", "plastic_item": "plastic",
    "cardboard": "paper", "drink_carton": "paper", "paper_cup": "paper", "newspaper": "paper", "paper_item": "paper",
    "glass_bottle": "glass", "glass_jar": "glass", "glass_item": "glass",
    "aluminum_can": "metal", "metal_container": "metal", "metal_lid": "metal", "aerosol": "metal", "metal_item": "metal",
    "organic_item": "organic",
    # Not for the home recycling bin: recognised so that they are not mistaken for something else.
    "battery": "other", "blister_pack": "other", "textile": "other",
}
LABELS = list(MATERIAL)

TACO = {
    "plastic_bottle": ["Clear plastic bottle", "Other plastic bottle"],
    "plastic_container": ["Disposable food container", "Spread tub", "Other plastic container", "Tupperware"],
    "plastic_bag": ["Plastic film", "Other plastic wrapper", "Crisp packet", "Single-use carrier bag", "Garbage bag", "Polypropylene bag"],
    "plastic_cup": ["Disposable plastic cup", "Other plastic cup"],
    "plastic_lid": ["Plastic bottle cap", "Plastic lid"],
    "foam": ["Styrofoam piece", "Foam cup", "Foam food container"],
    "plastic_item": ["Other plastic", "Plastic straw", "Plastic utensils", "Plastic glooves", "Squeezable tube", "Six pack rings"],
    "cardboard": ["Other carton", "Corrugated carton", "Meal carton", "Egg carton", "Pizza box", "Toilet tube"],
    "drink_carton": ["Drink carton"],
    "paper_cup": ["Paper cup"],
    "newspaper": ["Magazine paper"],
    "paper_item": ["Normal paper", "Tissues", "Paper bag", "Wrapping paper", "Paper straw"],
    "glass_bottle": ["Glass bottle"],
    "glass_jar": ["Glass jar"],
    "glass_item": ["Broken glass", "Glass cup"],
    "aluminum_can": ["Drink can"],
    "metal_container": ["Food Can"],
    "metal_lid": ["Metal bottle cap", "Metal lid"],
    "aerosol": ["Aerosol"],
    "metal_item": ["Aluminium foil", "Scrap metal", "Pop tab"],
    "organic_item": ["Food waste"],
    "battery": ["Battery"],
    "blister_pack": ["Aluminium blister pack", "Carded blister pack"],
    "textile": ["Shoe"],
}
TACO_LABEL = {name: item for item, names in TACO.items() for name in names}

# In the order of the dataset's data.yaml.
BD = ["blister_pack", "plastic_lid", "foam", "plastic_bottle", "plastic_cup", "plastic_bag", "aluminum_can", "drink_carton"]


def bower_label(kind, material):
    """Item for a Bower object type and material, or None to leave it as background."""
    kind, m = kind or "", (material or "").lower()
    group = next((g for g, words in {"plastic": ["plastic"], "paper": ["fiber"], "glass": ["glass"], "metal": ["metal"]}.items() if any(w in m for w in words)), None)
    if "Battery" in kind:
        return "battery"
    if "Textiles" == (material or ""):
        return "textile"
    if "Blister" in kind:
        return "blister_pack"
    if kind.startswith("Aerosol"):
        return "aerosol"
    if "Carton" in kind:
        return "drink_carton"
    if kind.startswith("Flexibles"):
        return {"plastic": "plastic_bag", "paper": "paper_item", "metal": "metal_item"}.get(group, "plastic_bag" if m == "composite" else None)
    if kind.startswith("Book"):
        return "newspaper"
    if kind.startswith("Lid"):
        return {"plastic": "plastic_lid", "metal": "metal_lid"}.get(group)
    if group == "plastic":
        if kind in ("Bottle", "Jug"):
            return "plastic_bottle"
        return "plastic_container" if kind.startswith(("Jar", "Cup", "Box", "Can")) else "plastic_item"
    if group == "paper":
        return "cardboard" if kind.startswith(("Box", "Can")) else "paper_cup" if kind.startswith("Cup") else "paper_item"
    if group == "glass":
        return {"Bottle": "glass_bottle", "Jar": "glass_jar"}.get(kind, "glass_item")
    if group == "metal":  # drink and food cans are told apart by hand, see labels_cans.json
        return "metal_container" if kind.startswith("Box") else "aluminum_can" if kind == "Bottle" else "metal_item"
    return None
