const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const webDir = path.join(root, "mobile", "www");

// Telefon potrzebuje własnej kopii strony. Najpierw usuwamy tylko poprzednią
// kopię wygenerowaną w mobile/www, a potem kopiujemy tam stronę i obrazki.
fs.rmSync(webDir, { recursive: true, force: true });
fs.cpSync(path.join(root, "web"), webDir, { recursive: true });
fs.cpSync(path.join(root, "cards"), path.join(webDir, "cards"), { recursive: true });

// Na zwykłej stronie obrazki są folder wyżej (../cards).
// W telefonie leżą obok strony, więc zmieniamy ścieżki na ./cards.
for (const file of fs.readdirSync(webDir)) {
  if (!file.endsWith(".html") && !file.endsWith(".js") && !file.endsWith(".css")) continue;
  const filePath = path.join(webDir, file);
  if (!fs.statSync(filePath).isFile()) continue;
  let content = fs.readFileSync(filePath, "utf8");
  content = content.replaceAll("../cards/", "./cards/");
  fs.writeFileSync(filePath, content);
}

console.log("Przygotowano zasoby mobilne w mobile/www.");
