import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useContent } from "../../content/useContent";
import { l } from "../../content/l";
import type { L } from "../../content/types";
import { Rich } from "../../ui/CodeBlock";

interface MiniTable {
  name: string;
  cols: string[];
  rows: string[][];
  key?: string[];
}
const STEPS: { title: L; text: L; tables: MiniTable[] }[] = [
  {
    title: l("Normallaşdırılmamış cədvəl", "Unnormalised table", "Normalleştirilmemiş tablo", "Ненормализованная таблица"),
    text: l("Bir hücrədə bir neçə dəyər var (\"Pen, Mug\"), müştərinin şəhəri hər sifarişdə təkrarlanır. Şəhəri dəyişsək, bütün sətirləri dəyişməliyik — unutsaq, məlumat ziddiyyətli olar.", "One cell holds several values (\"Pen, Mug\") and the customer's city repeats on every order. Changing the city means updating every row — forget one and the data contradicts itself."),
    tables: [{ name: "orders", cols: ["order_id", "customer", "city", "products", "prices"], rows: [["1", "Aysel", "Baku", "Pen, Mug", "2, 8"], ["2", "Aysel", "Baku", "Lamp", "30"], ["3", "Murad", "Ganja", "Pen", "2"]] }],
  },
  {
    title: l("1NF: hər hücrədə bir dəyər", "1NF: one value per cell", "1NF: hücre başına tek değer", "1НФ: одно значение в ячейке"),
    text: l("Hər hücrə atomar (bölünməz) olur və təkrarlanan qruplar yoxdur. Açar indi (order_id, product)-dir.", "Every cell is atomic and there are no repeating groups. The key is now (order_id, product)."),
    tables: [{ name: "order_lines", key: ["order_id", "product"], cols: ["order_id", "product", "price", "customer", "city"], rows: [["1", "Pen", "2", "Aysel", "Baku"], ["1", "Mug", "8", "Aysel", "Baku"], ["2", "Lamp", "30", "Aysel", "Baku"], ["3", "Pen", "2", "Murad", "Ganja"]] }],
  },
  {
    title: l("2NF: qismən asılılıqları çıxarmaq", "2NF: remove partial dependencies", "2NF: kısmi bağımlılıkları kaldır", "2НФ: убрать частичные зависимости"),
    text: l("price yalnız product-dan, customer və city yalnız order_id-dən asılıdır — açarın bir hissəsindən. Onları öz cədvəllərinə köçürürük.", "price depends only on product, and customer/city only on order_id — each on part of the key. They move to their own tables."),
    tables: [
      { name: "order_lines", key: ["order_id", "product"], cols: ["order_id", "product"], rows: [["1", "Pen"], ["1", "Mug"], ["2", "Lamp"], ["3", "Pen"]] },
      { name: "products", key: ["product"], cols: ["product", "price"], rows: [["Pen", "2"], ["Mug", "8"], ["Lamp", "30"]] },
      { name: "orders", key: ["order_id"], cols: ["order_id", "customer", "city"], rows: [["1", "Aysel", "Baku"], ["2", "Aysel", "Baku"], ["3", "Murad", "Ganja"]] },
    ],
  },
  {
    title: l("3NF: tranzitiv asılılıqları çıxarmaq", "3NF: remove transitive dependencies", "3NF: geçişli bağımlılıkları kaldır", "3НФ: убрать транзитивные зависимости"),
    text: l("orders-də city açardan yox, customer-dən asılıdır (order_id → customer → city). Müştəriləri ayrıca cədvələ çıxarırıq. İndi hər fakt bir dəfə saxlanır.", "In orders, city depends on customer, not on the key (order_id → customer → city). Customers get their own table. Now every fact is stored exactly once."),
    tables: [
      { name: "order_lines", key: ["order_id", "product"], cols: ["order_id", "product"], rows: [["1", "Pen"], ["1", "Mug"], ["2", "Lamp"], ["3", "Pen"]] },
      { name: "products", key: ["product"], cols: ["product", "price"], rows: [["Pen", "2"], ["Mug", "8"], ["Lamp", "30"]] },
      { name: "orders", key: ["order_id"], cols: ["order_id", "customer"], rows: [["1", "Aysel"], ["2", "Aysel"], ["3", "Murad"]] },
      { name: "customers", key: ["customer"], cols: ["customer", "city"], rows: [["Aysel", "Baku"], ["Murad", "Ganja"]] },
    ],
  },
];

const QUIZ: { table: string; q: L; options: string[]; answer: number; why: L }[] = [
  { table: "students(id, name, phones = '050…, 055…')", q: l("Hansı normal forma pozulub?", "Which normal form is violated?"), options: ["1NF", "2NF", "3NF"], answer: 0, why: l("phones bir hücrədə bir neçə dəyər saxlayır — atomar deyil.", "phones keeps several values in one cell — not atomic.") },
  { table: "enrollments(student_id, course_id, course_title)   PK = (student_id, course_id)", q: l("Hansı normal forma pozulub?", "Which normal form is violated?"), options: ["1NF", "2NF", "3NF"], answer: 1, why: l("course_title yalnız course_id-dən asılıdır — kompozit açarın bir hissəsindən.", "course_title depends only on course_id — part of the composite key.") },
  { table: "employees(id, name, dept_id, dept_name)   PK = id", q: l("Hansı normal forma pozulub?", "Which normal form is violated?"), options: ["1NF", "2NF", "3NF"], answer: 2, why: l("dept_name açardan deyil, dept_id-dən asılıdır: id → dept_id → dept_name (tranzitiv).", "dept_name depends on dept_id, not the key: id → dept_id → dept_name (transitive).") },
];

export function NormalTab() {
  const { t } = useI18n();
  const { tx } = useContent();
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Record<number, number>>({});
  const s = STEPS[i];
  return (
    <div className="lab-grid">
      <div className="card">
        <div className="tabs" role="tablist">
          {STEPS.map((x, k) => (
            <button key={k} type="button" role="tab" className="tab" aria-selected={k === i} onClick={() => setI(k)}>
              {tx(x.title)}
            </button>
          ))}
        </div>
        <p className="lab-explain mt">
          <Rich text={tx(s.text)} />
        </p>
        <div className="db-norm">
          {s.tables.map((tb) => (
            <div key={tb.name} className="db-norm-table">
              <div className="small">
                <b>{tb.name}</b>
              </div>
              <table className="lab-table small">
                <thead>
                  <tr>
                    {tb.cols.map((c) => (
                      <th key={c}>{tb.key?.includes(c) ? `🔑 ${c}` : c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tb.rows.map((r, k) => (
                    <tr key={k}>
                      {r.map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <h3 className="lab-section-title">{t("dbstudio.normQuiz")}</h3>
        {QUIZ.map((q, k) => (
          <div key={k} className="mt">
            <code className="small">{q.table}</code>
            <p className="small">{tx(q.q)}</p>
            <div className="row wrap">
              {q.options.map((o, j) => (
                <button key={o} type="button" className={`btn${ans[k] === j ? (j === q.answer ? " ok" : " bad") : ""}`} onClick={() => setAns({ ...ans, [k]: j })}>
                  {o}
                </button>
              ))}
            </div>
            {ans[k] !== undefined && <p className={`lab-feedback ${ans[k] === q.answer ? "ok" : "bad"} small`}>{ans[k] === q.answer ? tx(q.why) : t("lab.wrong")}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
