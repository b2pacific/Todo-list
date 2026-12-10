

const express = require("express");
const bodyParser = require("body-parser");
const mongoose=require("mongoose")
const _=require("lodash");

const app = express();

app.set('view engine', 'ejs');

app.use(bodyParser.urlencoded({extended: true}));
app.use(express.static("public"));

mongoose.connect("mongodb://localhost:27017/todolistDB").catch(function(err) {
  console.error("Could not connect to MongoDB", err);
});

const itemSchema={
  name: String
};

const Item=mongoose.model("Item", itemSchema);

const item1=new Item({
  name: "Welcome to your todolist!"
});

const item2=new Item({
  name: "Hit + to add an Item"
});

const item3=new Item({
  name: "<-- Hit this to delete an Item"
});

const defaultItems=[item1, item2, item3];

const listSchema={
  name: String,
  items: [itemSchema]
};

const List=mongoose.model("List", listSchema);


// Redirect to a list by name. Encoding the name keeps a value like "/evil.com"
// from turning into a protocol-relative redirect to another site.
function redirectToList(res, listName) {
  res.redirect("/" + encodeURIComponent(listName));
}

app.get("/", async function(req, res, next) {
  try {
    const foundItems = await Item.find({});
    if (foundItems.length === 0) {
      await Item.insertMany(defaultItems);
      console.log("Successfully saved default items to DB.");
      res.redirect("/");
    } else {
      res.render("list", {listTitle: "Today", newListItems: foundItems});
    }
  } catch (err) {
    next(err);
  }
});

app.post("/", async function(req, res, next) {
  const itemName = req.body.newItem;
  const listName = req.body.list;

  const item = new Item({
    name: itemName
  });

  try {
    if (listName === "Today") {
      await item.save();
      res.redirect("/");
    } else {
      const foundList = await List.findOne({name: listName});
      if (foundList) {
        foundList.items.push(item);
        await foundList.save();
      }
      redirectToList(res, listName);
    }
  } catch (err) {
    next(err);
  }
});

app.post("/delete", async function(req, res, next) {
  const checkedBoxId = req.body.checkbox;
  const listName = req.body.listName;

  try {
    if (listName === "Today") {
      await Item.findByIdAndDelete(checkedBoxId);
      console.log("Successfully deleted checked item.");
      res.redirect("/");
    } else {
      await List.findOneAndUpdate({name: listName}, {$pull: {items: {_id: checkedBoxId}}});
      redirectToList(res, listName);
    }
  } catch (err) {
    next(err);
  }
});

app.get("/:category", async function(req, res, next) {
  const customListname = _.capitalize(req.params.category);

  try {
    const foundList = await List.findOne({name: customListname});
    if (!foundList) {
      const list = new List({
        name: customListname,
        items: defaultItems
      });
      await list.save();
      redirectToList(res, customListname);
    } else {
      res.render("list", {listTitle: foundList.name, newListItems: foundList.items});
    }
  } catch (err) {
    next(err);
  }
});

app.get("/about", function(req, res){
  res.render("about");
});

app.listen(3000, function() {
  console.log("Server started on port 3000");
});
