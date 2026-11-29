import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "haskell",
  "codeLang": "haskell",
  "intro": {
    "az": "Haskell təmiz funksional dildir: funksiyalar riyazi funksiyalar kimi işləyir, dəyişənlər dəyişmir, tiplər çox güclüdür. Öyrənmək çətin görünə bilər, amma düşüncə tərzinizi dəyişir və başqa dillərdə də daha yaxşı kod yazmağa kömək edir. Kodu `runghc Main.hs` və ya `ghci` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Haskell proqramı `main` funksiyasından başlayır. Ekrana çap etmək kimi \"yan təsirlər\" `IO` adlı xüsusi tipin içində olur — dil təmiz hesablamanı xarici dünyadan ayırır. `do` bloku bir neçə IO addımını ardıcıl yazmağa imkan verir."
      },
      "points": [
        {
          "az": "`putStrLn` mətni çap edir, `print` istənilən göstərilə bilən dəyəri."
        },
        {
          "az": "`++` iki mətni (siyahını) birləşdirir."
        },
        {
          "az": "Şərh `--` ilə yazılır."
        }
      ],
      "code": "main :: IO ()\nmain = do\n  let name = \"Aysel\"\n  putStrLn \"Salam, Haskell!\"\n  putStrLn (\"Xoş gəldin, \" ++ name ++ \"!\")\n  print (2 + 3 * 4)",
      "output": "Salam, Haskell!\nXoş gəldin, Aysel!\n14"
    },
    {
      "id": "types",
      "title": {
        "az": "Tiplər"
      },
      "simple": {
        "az": "Haskell-də hər ifadənin tipi var və kompilyator onu çox vaxt özü tapır (tip çıxarışı). Tip imzası `::` ilə yazılır və funksiyanın nə qəbul edib nə qaytardığını göstərir — sənədləşmə kimi."
      },
      "points": [
        {
          "az": "Əsas tiplər: `Int`, `Integer` (limitsiz), `Double`, `Bool`, `Char`, `String`."
        },
        {
          "az": "`add :: Int -> Int -> Int` — iki `Int` alır, `Int` qaytarır."
        },
        {
          "az": "Dəyişənlər dəyişməzdir: `x = 5` bir dəfəlik bağlamadır."
        },
        {
          "az": "`show` dəyəri mətnə çevirir."
        }
      ],
      "code": "area :: Double -> Double\narea r = pi * r * r\n\nbig :: Integer\nbig = 2 ^ 70\n\nmain :: IO ()\nmain = do\n  putStrLn (\"Sahə: \" ++ show (area 1))\n  print big",
      "output": "Sahə: 3.141592653589793\n1180591620717411303424"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar və nümunə uyğunlaşdırma"
      },
      "simple": {
        "az": "Funksiyanı bir neçə \"hal\" üçün ayrıca yazmaq olar — buna nümunə uyğunlaşdırma (pattern matching) deyilir. Mühafizəçilər (`|`) şərtləri səliqəli yazmağa imkan verir."
      },
      "points": [
        {
          "az": "Funksiya çağırışında mötərizə və vergül yoxdur: `add 2 3`."
        },
        {
          "az": "Hallar: `fact 0 = 1` və `fact n = n * fact (n - 1)`."
        },
        {
          "az": "Mühafizəçi: `grade s | s >= 90 = \"A\" | otherwise = \"F\"`."
        },
        {
          "az": "`where` köməkçi tərifləri funksiyanın altında yazmağa imkan verir."
        }
      ],
      "code": "fact :: Integer -> Integer\nfact 0 = 1\nfact n = n * fact (n - 1)\n\ngrade :: Int -> String\ngrade s\n  | s >= 90   = \"A\"\n  | s >= 60   = \"B\"\n  | otherwise = \"F\"\n\nmain :: IO ()\nmain = do\n  print (fact 10)\n  mapM_ (putStrLn . grade) [95, 72, 40]",
      "output": "3628800\nA\nB\nF"
    },
    {
      "id": "lists",
      "title": {
        "az": "Siyahılar"
      },
      "simple": {
        "az": "Siyahı Haskell-in əsas məlumat strukturudur. Siyahı başdan (`head`) və qalan hissədən (`tail`) ibarətdir: `x:xs`. Siyahı ifadələri (list comprehension) riyazi çoxluq yazılışına bənzəyir."
      },
      "points": [
        {
          "az": "`[1..10]` — diapazon; `x : xs` — başa əlavə."
        },
        {
          "az": "`length`, `sum`, `reverse`, `take 3`, `elem x xs`."
        },
        {
          "az": "Siyahı ifadəsi: `[x * x | x <- [1..10], even x]`."
        },
        {
          "az": "Tənbəllik: `take 5 [1..]` sonsuz siyahıdan yalnız lazım olanı hesablayır."
        }
      ],
      "code": "main :: IO ()\nmain = do\n  let nums = [1 .. 10]\n  print [x * x | x <- nums, even x]\n  print (sum nums, length nums)\n  print (take 5 [1, 3 ..])",
      "output": "[4,16,36,64,100]\n(55,10)\n[1,3,5,7,9]"
    },
    {
      "id": "higher-order",
      "title": {
        "az": "Yüksək səviyyəli funksiyalar"
      },
      "simple": {
        "az": "Funksiyalar başqa funksiyaları arqument kimi qəbul edə və qaytara bilər. `map`, `filter`, `foldr` dövrləri əvəz edir. Kompozisiya (`.`) funksiyaları boru kimi birləşdirir."
      },
      "points": [
        {
          "az": "`map (*2) xs` — hər elementə tətbiq; `filter even xs` — süzmə."
        },
        {
          "az": "`foldr (+) 0 xs` — siyahını bir dəyərə \"bükmək\"."
        },
        {
          "az": "Lambda: `\\x -> x + 1`."
        },
        {
          "az": "Kompozisiya: `(sum . map (*2)) xs`; `$` mötərizələri azaldır."
        }
      ],
      "code": "main :: IO ()\nmain = do\n  let xs = [1 .. 6]\n  print (map (* 2) xs)\n  print (filter odd xs)\n  print (foldr (+) 0 xs)\n  print $ (sum . map (\\x -> x * x)) xs",
      "output": "[2,4,6,8,10,12]\n[1,3,5]\n21\n91"
    },
    {
      "id": "data-types",
      "title": {
        "az": "Öz tiplərimiz"
      },
      "simple": {
        "az": "`data` açar sözü ilə yeni tip yaradılır. Tip bir neçə varianta (konstruktora) malik ola bilər — məsələn, fiqur ya dairə, ya düzbucaqlıdır. Kompilyator bütün halların işləndiyini yoxlaya bilər."
      },
      "points": [
        {
          "az": "`data Shape = Circle Double | Rect Double Double`."
        },
        {
          "az": "`deriving (Show, Eq)` — çap və müqayisəni avtomatik əlavə edir."
        },
        {
          "az": "Qeyd sintaksisi: `data User = User { name :: String, age :: Int }`."
        }
      ],
      "code": "data Shape = Circle Double | Rect Double Double\n  deriving Show\n\narea :: Shape -> Double\narea (Circle r) = 3 * r * r\narea (Rect w h) = w * h\n\nmain :: IO ()\nmain = do\n  let shapes = [Circle 1, Rect 2 3]\n  mapM_ print shapes\n  print (sum (map area shapes))",
      "output": "Circle 1.0\nRect 2.0 3.0\n9.0"
    },
    {
      "id": "maybe",
      "title": {
        "az": "Maybe və Either: təhlükəsiz nəticələr"
      },
      "simple": {
        "az": "Haskell-də `null` yoxdur. Nəticə olmaya bilərsə, `Maybe` istifadə olunur: `Just dəyər` və ya `Nothing`. Xəta səbəbini də bildirmək üçün `Either`: `Right nəticə` və ya `Left xəta`. Kompilyator hər iki halı nəzərə almağa məcbur edir."
      },
      "points": [
        {
          "az": "`safeDiv :: Int -> Int -> Maybe Int`."
        },
        {
          "az": "`case x of Just v -> ...; Nothing -> ...`."
        },
        {
          "az": "`maybe standart f x` — qısa yazılış."
        },
        {
          "az": "`lookup` lüğətdə axtarır və `Maybe` qaytarır."
        }
      ],
      "code": "safeDiv :: Int -> Int -> Either String Int\nsafeDiv _ 0 = Left \"sıfıra bölmək olmaz\"\nsafeDiv a b = Right (a `div` b)\n\nmain :: IO ()\nmain = do\n  print (safeDiv 10 2)\n  print (lookup \"Murad\" [(\"Aysel\", 24), (\"Murad\", 31)])\n  case safeDiv 1 0 of\n    Left err -> putStrLn (\"Xəta: \" ++ err)\n    Right v  -> print v",
      "output": "Right 5\nJust 31\nXəta: sıfıra bölmək olmaz"
    },
    {
      "id": "typeclasses",
      "title": {
        "az": "Tip sinifləri"
      },
      "simple": {
        "az": "Tip sinfi (type class) interfeys kimidir: \"bu tip müqayisə oluna bilər\" (`Eq`, `Ord`), \"çap oluna bilər\" (`Show`). Öz tipiniz üçün `instance` yazıb onu sinfə daxil edirsiniz."
      },
      "points": [
        {
          "az": "`class Describable a where describe :: a -> String`."
        },
        {
          "az": "`instance Describable Bool where ...` — konkret tip üçün tətbiq."
        },
        {
          "az": "İmzada məhdudiyyət: `largest :: Ord a => [a] -> a`."
        }
      ],
      "code": "class Describable a where\n  describe :: a -> String\n\ndata Light = Red | Green\n\ninstance Describable Light where\n  describe Red   = \"dayan\"\n  describe Green = \"keç\"\n\nlargest :: Ord a => [a] -> a\nlargest = maximum\n\nmain :: IO ()\nmain = do\n  putStrLn (describe Red ++ \", \" ++ describe Green)\n  print (largest [3, 9, 2 :: Int])\n  print (largest \"haskell\")",
      "output": "dayan, keç\n9\n's'"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
