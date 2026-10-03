router.post("/", upload.single("image"), async (req, res) => {
  try {
    const { name, price, description, restaurant } = req.body; // Added restaurant here
    const image = req.file ? `/uploads/${req.file.filename}` : "";

    const newItem = new Menu({ 
      name, 
      price, 
      description, 
      image,
      restaurant // Save the restaurant reference ID
    });
    
    const savedItem = await newItem.save();
    res.status(201).json(savedItem);
  } catch (error) {
    console.error("Menu save error:", error);
    res.status(500).json({ message: "Error saving item" });
  }
});