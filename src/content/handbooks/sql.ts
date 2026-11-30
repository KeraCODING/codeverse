import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "sql",
  "codeLang": "sql",
  "intro": {
    "az": "SQL verilənlər bazası ilə danışmağın dilidir: hər tətbiqin — onlayn mağazanın, bankın, sosial şəbəkənin — arxasında cədvəllər və SQL sorğuları dayanır. Bu dərslik bütün əsas mövzuları bir yerdə siyahılayır: SELECT-dən birləşmələrə, qruplaşdırmaya, məlumatı dəyişməyə, cədvəl yaratmağa və alt sorğulara qədər. Nümunələr Code Lab-ın təcrübə bazasında (users, orders) işləyir."
  },
  "chapters": [
    {
      "id": "select",
      "title": {
        "az": "SELECT: məlumatı oxumaq"
      },
      "simple": {
        "az": "`SELECT` cədvəldən sütunları seçir: \"bu sütunları, bu cədvəldən ver\". Nəticə yeni, müvəqqəti cədvəldir. `AS` sütuna yeni ad (ləqəb) verir, hesablanmış sütunlar da yaratmaq olar."
      },
      "points": [
        {
          "az": "`SELECT name, city FROM users;` — iki sütun."
        },
        {
          "az": "`SELECT *` bütün sütunları verir — real layihədə lazım olanları adlandırın."
        },
        {
          "az": "`AS` — ləqəb: `amount * 1.18 AS with_vat`."
        },
        {
          "az": "`DISTINCT` təkrarları silir."
        }
      ],
      "code": "SELECT DISTINCT city\nFROM users\nORDER BY city;",
      "output": "city\nBaku\nGanja\nShaki"
    },
    {
      "id": "where",
      "title": {
        "az": "WHERE, ORDER BY, LIMIT"
      },
      "simple": {
        "az": "`WHERE` sətirləri şərtə görə süzür, `ORDER BY` sıralayır, `LIMIT` sayını məhdudlaşdırır. Sıra həmişə belədir: əvvəl süz, sonra düz, sonra kəs."
      },
      "points": [
        {
          "az": "Müqayisə: `=`, `<>`, `<`, `>=`; birləşdirmə: `AND`, `OR`, `NOT`."
        },
        {
          "az": "`BETWEEN 20 AND 30`, `IN ('Baku', 'Ganja')`, `LIKE 'A%'`."
        },
        {
          "az": "NULL yalnız `IS NULL` / `IS NOT NULL` ilə yoxlanır."
        },
        {
          "az": "`ORDER BY age DESC` — böyükdən kiçiyə."
        }
      ],
      "code": "SELECT name, age\nFROM users\nWHERE city IN ('Baku', 'Ganja') AND age IS NOT NULL\nORDER BY age DESC\nLIMIT 2;",
      "output": "name  | age\nMason | 31\nAlice | 24"
    },
    {
      "id": "aggregate",
      "title": {
        "az": "Aqreqat funksiyalar və GROUP BY"
      },
      "simple": {
        "az": "Aqreqat funksiyalar çox sətiri bir dəyərə yığır: say, cəm, orta. `GROUP BY` sətirləri qruplara bölür və hər qrup üçün ayrıca hesablayır. `HAVING` qrupları süzür (WHERE isə qruplaşdırmadan əvvəl sətirləri)."
      },
      "points": [
        {
          "az": "`COUNT(*)`, `SUM(x)`, `AVG(x)`, `MIN(x)`, `MAX(x)`."
        },
        {
          "az": "`GROUP BY city` — hər şəhər üçün bir sətir."
        },
        {
          "az": "`HAVING COUNT(*) > 1` — yalnız böyük qruplar."
        },
        {
          "az": "`COUNT(age)` NULL-ları saymır, `COUNT(*)` sayır."
        }
      ],
      "code": "SELECT city, COUNT(*) AS people, AVG(age) AS avg_age\nFROM users\nGROUP BY city\nHAVING COUNT(*) >= 1\nORDER BY people DESC, city;",
      "output": "city  | people | avg_age\nBaku  | 2      | 21.5\nGanja | 1      | 31\nShaki | 1      | NULL"
    },
    {
      "id": "joins",
      "title": {
        "az": "JOIN: cədvəlləri birləşdirmək"
      },
      "simple": {
        "az": "Məlumat təkrarlanmasın deyə müxtəlif cədvəllərdə saxlanır: istifadəçilər bir yerdə, sifarişlər başqa yerdə. `JOIN` onları ortaq sütuna (xarici açar) görə yan-yana qoyur. `LEFT JOIN` sol cədvəlin uyğunluğu olmayan sətirlərini də saxlayır."
      },
      "points": [
        {
          "az": "`JOIN orders o ON o.user_id = u.id` — yalnız uyğun cütlər (INNER)."
        },
        {
          "az": "`LEFT JOIN` — sifarişi olmayan istifadəçilər də qalır (sifariş sütunları NULL)."
        },
        {
          "az": "Cədvəl ləqəbləri (`u`, `o`) sorğunu qısaldır."
        },
        {
          "az": "`ON` şərtini unutmaq hər sətiri hər sətirlə cütləşdirir."
        }
      ],
      "code": "SELECT u.name, COUNT(o.id) AS orders, COALESCE(SUM(o.amount), 0) AS total\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id\nORDER BY total DESC;",
      "output": "name  | orders | total\nMason | 1      | 45\nAlice | 2      | 14.5\nLaura | 1      | 12.5\nEthan | 0      | 0"
    },
    {
      "id": "modify",
      "title": {
        "az": "INSERT, UPDATE, DELETE"
      },
      "simple": {
        "az": "Məlumatı dəyişmək üçün üç əmr var: `INSERT` yeni sətir əlavə edir, `UPDATE` mövcudu dəyişir, `DELETE` silir. `UPDATE` və `DELETE`-də `WHERE` yazmağı unutmaq bütün cədvəli dəyişir — ən təhlükəli səhvdir."
      },
      "points": [
        {
          "az": "`INSERT INTO users (name, city, age) VALUES ('Nancy', 'Baku', 27);`."
        },
        {
          "az": "`UPDATE users SET age = age + 1 WHERE id = 1;`."
        },
        {
          "az": "`DELETE FROM orders WHERE amount < 5;`."
        },
        {
          "az": "Əvvəlcə eyni `WHERE` ilə `SELECT` edib nəyin dəyişəcəyini yoxlayın."
        }
      ],
      "code": "INSERT INTO users (name, city, age) VALUES ('Nancy', 'Baku', 27);\nUPDATE users SET age = age + 1 WHERE name = 'Alice';\nDELETE FROM orders WHERE amount < 5;\nSELECT (SELECT COUNT(*) FROM users) AS users,\n       (SELECT age FROM users WHERE name = 'Alice') AS alice_age,\n       (SELECT COUNT(*) FROM orders) AS orders;",
      "output": "users | alice_age | orders\n5     | 25        | 3",
      "tip": {
        "az": "Code Lab-da baza hər işə salınmada yenidən yaradılır, ona görə burada istədiyiniz qədər sınaya bilərsiniz."
      }
    },
    {
      "id": "create",
      "title": {
        "az": "CREATE TABLE və məhdudiyyətlər"
      },
      "simple": {
        "az": "Cədvəl yaradanda hər sütunun tipi və qaydaları (məhdudiyyətləri) göstərilir. Məhdudiyyətlər səhv məlumatın bazaya düşməsinin qarşısını alır: boş ad, mənfi qiymət, mövcud olmayan istifadəçiyə sifariş."
      },
      "points": [
        {
          "az": "`PRIMARY KEY` — hər sətrin unikal nömrəsi."
        },
        {
          "az": "`NOT NULL`, `UNIQUE`, `DEFAULT 0`, `CHECK (price > 0)`."
        },
        {
          "az": "`REFERENCES users(id)` — xarici açar."
        },
        {
          "az": "`ALTER TABLE ... ADD COLUMN`, `DROP TABLE` — quruluşu dəyişmək/silmək."
        }
      ],
      "code": "CREATE TABLE products (\n  id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL UNIQUE,\n  price REAL NOT NULL CHECK (price > 0),\n  stock INTEGER DEFAULT 0\n);\nINSERT INTO products (name, price) VALUES ('Notebook', 12.5), ('Pen', 2);\nSELECT name, price, stock FROM products ORDER BY price;",
      "output": "name     | price | stock\nPen      | 2     | 0\nNotebook | 12.5  | 0"
    },
    {
      "id": "subqueries",
      "title": {
        "az": "Alt sorğular və CTE"
      },
      "simple": {
        "az": "Alt sorğu başqa sorğunun içindəki sorğudur: \"orta yaşdan böyük olanları tap\" — əvvəl orta hesablanır, sonra müqayisə olunur. `WITH` (CTE) mürəkkəb sorğunu adlandırılmış addımlara bölür və oxunaqlı edir."
      },
      "points": [
        {
          "az": "`WHERE age > (SELECT AVG(age) FROM users)`."
        },
        {
          "az": "`WHERE id IN (SELECT user_id FROM orders)` — sifarişi olanlar."
        },
        {
          "az": "`WITH totals AS (SELECT ...) SELECT ... FROM totals`."
        },
        {
          "az": "`CASE WHEN ... THEN ... ELSE ... END` — sorğu içində şərt."
        }
      ],
      "code": "WITH totals AS (\n  SELECT user_id, SUM(amount) AS spent\n  FROM orders\n  GROUP BY user_id\n)\nSELECT u.name, t.spent,\n       CASE WHEN t.spent >= 14 THEN 'VIP' ELSE 'adi' END AS level\nFROM totals t\nJOIN users u ON u.id = t.user_id\nORDER BY t.spent DESC;",
      "output": "name  | spent | level\nMason | 45    | VIP\nAlice | 14.5  | VIP\nLaura | 12.5  | adi"
    },
    {
      "id": "indexes-transactions",
      "title": {
        "az": "İndekslər və tranzaksiyalar"
      },
      "simple": {
        "az": "İndeks kitabın sonundakı göstərici kimidir: verilənlər bazası bütün cədvəli oxumadan lazımi sətri tez tapır. Tranzaksiya bir neçə dəyişikliyi \"hamısı və ya heç biri\" qaydası ilə birləşdirir — məsələn, bir hesabdan pul çıxıb digərinə mütləq daxil olmalıdır."
      },
      "points": [
        {
          "az": "`CREATE INDEX idx_orders_user ON orders(user_id);` — JOIN və WHERE sütunları üçün."
        },
        {
          "az": "İndeks oxumanı sürətləndirir, amma yazmanı bir az yavaşladır."
        },
        {
          "az": "`BEGIN; ... COMMIT;` — dəyişiklikləri təsdiqləmək; `ROLLBACK;` — ləğv etmək."
        },
        {
          "az": "`EXPLAIN QUERY PLAN` (SQLite) sorğunun indeksdən istifadə edib-etmədiyini göstərir."
        }
      ],
      "code": "CREATE INDEX idx_orders_user ON orders(user_id);\n\nBEGIN;\nUPDATE orders SET amount = amount - 2 WHERE id = 1;\nINSERT INTO orders (user_id, product, amount) VALUES (1, 'Discount', 2);\nCOMMIT;\n\nSELECT SUM(amount) AS total FROM orders WHERE user_id = 1;",
      "output": "total\n14.5"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
