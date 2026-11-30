import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "solidity",
  "codeLang": "solidity",
  "intro": {
    "az": "Solidity Ethereum və digər EVM bloklarzəncirlərində ağıllı müqavilələr (smart contracts) yazmaq üçün dildir. Müqavilə blokzəncirə yerləşdirildikdən sonra dəyişdirilə bilməz və real pulu idarə edir, ona görə təhlükəsizlik birinci gəlir. Bu dərslik əsas tiplərdən hadisələrə, modifikatorlara və təhlükəsizlik qaydalarına qədər izah edir. Kodu Remix IDE-də (remix.ethereum.org) sınayın."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk müqavilə"
      },
      "simple": {
        "az": "Ağıllı müqavilə blokzəncirdə yaşayan proqramdır: öz ünvanı, yaddaşı (state) və funksiyaları var. Hər kəs onun funksiyalarını çağıra bilər. Faylın əvvəlində lisenziya və kompilyator versiyası yazılır."
      },
      "points": [
        {
          "az": "`pragma solidity ^0.8.24;` — kompilyator versiyası."
        },
        {
          "az": "`contract Ad { ... }` — sinifə bənzəyir."
        },
        {
          "az": "`public` dəyişən üçün avtomatik oxuma funksiyası (getter) yaradılır."
        },
        {
          "az": "`view` funksiya vəziyyəti dəyişmir və çağırmaq pulsuzdur."
        }
      ],
      "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract Hello {\n    string public greeting = \"Salam, Solidity!\";\n\n    function setGreeting(string calldata newGreeting) external {\n        greeting = newGreeting;\n    }\n}"
    },
    {
      "id": "types",
      "title": {
        "az": "Tiplər"
      },
      "simple": {
        "az": "Solidity statik tiplidir və hər tipin ölçüsü var. Pul məbləğləri `uint256` ilə saxlanır (onluq kəsr yoxdur — məbləğlər ən kiçik vahiddə, wei-də hesablanır). `address` hesabın və ya müqavilənin ünvanıdır."
      },
      "points": [
        {
          "az": "`uint256` (mənfi olmayan tam), `int256`, `bool`, `address`, `bytes32`, `string`."
        },
        {
          "az": "`1 ether == 1e18 wei` — məbləğləri wei ilə saxlayın."
        },
        {
          "az": "0.8 versiyasından daşma (overflow) avtomatik xəta verir."
        },
        {
          "az": "`constant` və `immutable` sabitlər qaz (gas) qənaət edir."
        }
      ],
      "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract Types {\n    uint256 public count = 10;\n    bool public active = true;\n    address public immutable owner;\n    uint256 public constant FEE = 0.01 ether;\n\n    constructor() {\n        owner = msg.sender; // müqaviləni yerləşdirən\n    }\n\n    function feeInWei() external pure returns (uint256) {\n        return FEE; // 10000000000000000\n    }\n}"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar və görünürlük"
      },
      "simple": {
        "az": "Hər funksiyanın görünürlüyü göstərilməlidir: `public`, `external` (yalnız xaricdən), `internal`, `private`. Vəziyyəti dəyişən funksiyanı çağırmaq tranzaksiyadır və qaz tələb edir; `view` və `pure` funksiyalar isə pulsuz oxunur."
      },
      "points": [
        {
          "az": "`view` — vəziyyəti oxuyur, dəyişmir; `pure` — heç oxumur da."
        },
        {
          "az": "`payable` — funksiya ether qəbul edə bilər."
        },
        {
          "az": "`msg.sender` — funksiyanı çağıran ünvan; `msg.value` — göndərilən ether."
        },
        {
          "az": "`returns (uint256)` — nəticənin tipi."
        }
      ],
      "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract Counter {\n    uint256 private count;\n\n    function increment() external {\n        count += 1;\n    }\n\n    function get() external view returns (uint256) {\n        return count;\n    }\n\n    function add(uint256 a, uint256 b) external pure returns (uint256) {\n        return a + b;\n    }\n}"
    },
    {
      "id": "mappings",
      "title": {
        "az": "Mapping, massiv və struct"
      },
      "simple": {
        "az": "`mapping` blokzəncirdəki lüğətdir: ünvan → balans kimi. Bütün açarlar \"mövcuddur\" və standart olaraq sıfır qaytarır; mapping-i gəzmək (iterasiya) mümkün deyil. `struct` bir neçə sahəni birləşdirir."
      },
      "points": [
        {
          "az": "`mapping(address => uint256) public balances;`."
        },
        {
          "az": "`struct Task { string title; bool done; }` və `Task[] public tasks;`."
        },
        {
          "az": "`tasks.push(Task(\"...\", false))`, `tasks.length`."
        },
        {
          "az": "`storage` blokzəncirdə daimi, `memory` funksiya müddətində müvəqqəti yaddaşdır."
        }
      ],
      "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract TodoList {\n    struct Task {\n        string title;\n        bool done;\n    }\n\n    mapping(address => Task[]) private tasks;\n\n    function add(string calldata title) external {\n        tasks[msg.sender].push(Task(title, false));\n    }\n\n    function complete(uint256 i) external {\n        Task storage t = tasks[msg.sender][i];\n        t.done = true;\n    }\n\n    function count() external view returns (uint256) {\n        return tasks[msg.sender].length;\n    }\n}"
    },
    {
      "id": "errors",
      "title": {
        "az": "Yoxlamalar: require, revert, custom error"
      },
      "simple": {
        "az": "Şərt ödənməsə, tranzaksiya geri qaytarılır (revert) — bütün dəyişikliklər ləğv olunur, sanki heç nə olmayıb. Xüsusi xətalar (custom errors) mətndən ucuzdur və əlavə məlumat daşıyır."
      },
      "points": [
        {
          "az": "`require(şərt, \"mesaj\")` — ən sadə yoxlama."
        },
        {
          "az": "`error Insufficient(uint256 need);` və `revert Insufficient(x);`."
        },
        {
          "az": "`assert` yalnız \"heç vaxt baş verməməli\" daxili xətalar üçündür."
        },
        {
          "az": "Adi mətndə yalnız ASCII simvollar ola bilər; `ş`, `ə` kimi hərflər üçün `unicode\"...\"` literalı lazımdır — amma xəta mesajlarını qısa ASCII saxlamaq qaz qənaət edir."
        }
      ],
      "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract Vault {\n    mapping(address => uint256) public balances;\n\n    error InsufficientBalance(uint256 available, uint256 requested);\n\n    function deposit() external payable {\n        require(msg.value > 0, \"bos depozit\");\n        balances[msg.sender] += msg.value;\n    }\n\n    function withdraw(uint256 amount) external {\n        uint256 bal = balances[msg.sender];\n        if (amount > bal) revert InsufficientBalance(bal, amount);\n        balances[msg.sender] = bal - amount;\n        (bool ok, ) = msg.sender.call{value: amount}(\"\");\n        require(ok, \"gonderme ugursuz oldu\");\n    }\n}"
    },
    {
      "id": "events",
      "title": {
        "az": "Hadisələr (events)"
      },
      "simple": {
        "az": "Müqavilə baş verənləri hadisə kimi qeydə alır. Hadisələr blokzəncirin loq-larında saxlanır, ucuzdur və veb tətbiqlər (məsələn, ethers.js ilə) onlara qulaq asaraq interfeysi yeniləyir. `indexed` sahələrə görə axtarmaq olar."
      },
      "points": [
        {
          "az": "`event Transfer(address indexed from, address indexed to, uint256 value);`."
        },
        {
          "az": "`emit Transfer(msg.sender, to, amount);`."
        },
        {
          "az": "Müqavilənin içindən hadisələri oxumaq olmaz — onlar xarici dünya üçündür."
        }
      ],
      "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract SimpleToken {\n    mapping(address => uint256) public balanceOf;\n\n    event Transfer(address indexed from, address indexed to, uint256 value);\n\n    constructor() {\n        balanceOf[msg.sender] = 1000;\n    }\n\n    function transfer(address to, uint256 amount) external {\n        require(balanceOf[msg.sender] >= amount, \"balans catmir\");\n        balanceOf[msg.sender] -= amount;\n        balanceOf[to] += amount;\n        emit Transfer(msg.sender, to, amount);\n    }\n}"
    },
    {
      "id": "modifiers",
      "title": {
        "az": "Modifikatorlar və varislik"
      },
      "simple": {
        "az": "Modifikator funksiyadan əvvəl işləyən təkrar istifadə olunan yoxlamadır — məsələn, \"yalnız sahib çağıra bilər\". Müqavilələr `is` ilə varislik alır. Praktikada OpenZeppelin kimi yoxlanmış kitabxanaların hazır müqavilələri (`Ownable`, `ERC20`) istifadə olunur."
      },
      "points": [
        {
          "az": "`modifier onlyOwner() { require(msg.sender == owner); _; }` — `_` funksiyanın gövdəsinin yeridir."
        },
        {
          "az": "`function pause() external onlyOwner { ... }`."
        },
        {
          "az": "`contract MyToken is ERC20, Ownable { ... }`."
        },
        {
          "az": "`virtual` / `override` — üst müqavilənin funksiyasını əvəz etmək."
        }
      ],
      "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract Owned {\n    address public owner = msg.sender;\n\n    modifier onlyOwner() {\n        require(msg.sender == owner, \"yalniz sahib\");\n        _;\n    }\n}\n\ncontract Pausable is Owned {\n    bool public paused;\n\n    function setPaused(bool p) external onlyOwner {\n        paused = p;\n    }\n\n    modifier whenNotPaused() {\n        require(!paused, \"dayandirilib\");\n        _;\n    }\n}"
    },
    {
      "id": "security",
      "title": {
        "az": "Təhlükəsizlik"
      },
      "simple": {
        "az": "Müqavilədəki səhv milyonlarla dollara başa gələ bilər və geri qaytarılmır. Ən məşhur hücum reentrancy-dir: xarici müqaviləyə pul göndərəndə o, balans yenilənməmişdən əvvəl funksiyanı yenidən çağırır. Qayda: əvvəl yoxla, sonra vəziyyəti yenilə, ən sonda xarici çağırış et (Checks-Effects-Interactions)."
      },
      "points": [
        {
          "az": "Checks → Effects → Interactions ardıcıllığı."
        },
        {
          "az": "OpenZeppelin `ReentrancyGuard` (`nonReentrant`) əlavə qoruma verir."
        },
        {
          "az": "`tx.origin` ilə icazə yoxlamayın — `msg.sender` istifadə edin."
        },
        {
          "az": "Yerləşdirmədən əvvəl testlər (Foundry, Hardhat) və audit vacibdir."
        }
      ],
      "code": "// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract SafeBank {\n    mapping(address => uint256) public balances;\n\n    function deposit() external payable {\n        balances[msg.sender] += msg.value;\n    }\n\n    function withdrawAll() external {\n        uint256 amount = balances[msg.sender];\n        require(amount > 0, \"balans yoxdur\");      // 1. Checks\n        balances[msg.sender] = 0;                  // 2. Effects\n        (bool ok, ) = msg.sender.call{value: amount}(\"\"); // 3. Interactions\n        require(ok, \"gonderme ugursuz oldu\");\n    }\n}"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
