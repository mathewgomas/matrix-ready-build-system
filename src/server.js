import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import routes from "./routes/index.js";

const app = express();

app.use(express.json());
app.use(cookieParser()); // ✅ ADD THIS
app.use(routes);

app.listen(4000, () => {
  console.log("✅ Backend running at http://localhost:4000");
});