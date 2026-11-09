import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const csvPath = path.join(ROOT, "products_template.csv");

// Re-using the parseCsv function from import-products.mjs
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
  }
  return rows;
}

async function analyze() {
  console.log("Analyzing CSV:", csvPath);
  const raw = readFileSync(csvPath, "utf8");
  const rows = parseCsv(raw);
  const header = rows[0].map((h) => h.trim());
  const dataRows = rows.slice(1);

  console.log("\n--- CSV Inspection ---");
  const subcategoriesFromCsv = new Set();
  
  for (let r = 0; r < dataRows.length; r++) {
    const row = dataRows[r];
    const subcatIndex = header.indexOf("subcategory");
    const subcategory = row[subcatIndex];
    
    if (subcategory) {
      subcategoriesFromCsv.add(subcategory.trim());
    }

    // Check for issues in all fields
    for (let c = 0; c < row.length; c++) {
      const field = row[c];
      if (field.includes('\r')) console.log(`Row ${r+2}, col ${c+1} (${header[c]}): Contains \\r`);
      if (field !== field.trim()) console.log(`Row ${r+2}, col ${c+1} (${header[c]}): Has leading/trailing whitespace`);
      if (/[^\x20-\x7E\s]/.test(field)) console.log(`Row ${r+2}, col ${c+1} (${header[c]}): Contains special/unicode char: ${field}`);
    }
  }

  console.log("\n--- Subcategory Verification ---");
  const URL = (process.env.SUPABASE_URL || "").trim();
  const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  
  if (!URL || !SERVICE_KEY) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
    return;
  }

  const client = createClient(URL, SERVICE_KEY);

  const { data: subcats, error: subcatErr } = await client
    .from("subcategories")
    .select("name");
  
  if (subcatErr) {
    console.error("Error fetching subcategories:", subcatErr);
    return;
  }

  const subcatsFromSupabase = new Set(subcats.map(s => s.name));

  for (const subcat of subcategoriesFromCsv) {
    if (subcatsFromSupabase.has(subcat)) {
      console.log(`MATCH: "${subcat}"`);
    } else {
      console.log(`MISSING FROM SUPABASE: "${subcat}"`);
    }
  }
}

analyze().catch(console.error);
