import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "objectivec",
  "codeLang": "objc",
  "intro": {
    "az": "Objective-C C dilinə Smalltalk üslubunda mesaj göndərmə əlavə edən dildir. Swift-dən əvvəl iOS və macOS tətbiqlərinin əsas dili idi və bu gün də Apple-ın bir çox çərçivəsi (framework) və köhnə layihələr onunla yazılıb. Bu dərslik əsaslardan siniflərə, kolleksiyalara, bloklara və yaddaş idarəsinə qədər izah edir. Kodu Xcode-da və ya `clang -framework Foundation fayl.m` ilə kompilyasiya edin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Objective-C C-nin tam üst çoxluğudur: istənilən C kodu burada da işləyir. Üstündə obyektlər və mesajlar gəlir. `@\"...\"` Objective-C mətn obyektidir (`NSString`), `NSLog` isə onu konsola çap edir (tarix və proses adı ilə birlikdə)."
      },
      "points": [
        {
          "az": "`#import <Foundation/Foundation.h>` — əsas kitabxana."
        },
        {
          "az": "`@autoreleasepool { }` — müvəqqəti obyektlərin yaddaşını idarə edir."
        },
        {
          "az": "`NSLog(@\"Yaş: %d\", age)` — `%@` obyekt, `%d` tam ədəd üçündür."
        }
      ],
      "code": "#import <Foundation/Foundation.h>\n\nint main(void) {\n    @autoreleasepool {\n        NSString *name = @\"Aysel\";\n        NSLog(@\"Salam, Objective-C!\");\n        NSLog(@\"Xoş gəldin, %@!\", name);\n    }\n    return 0;\n}"
    },
    {
      "id": "messages",
      "title": {
        "az": "Mesaj göndərmə"
      },
      "simple": {
        "az": "Objective-C-də metod çağırmaq \"obyektə mesaj göndərmək\" adlanır və kvadrat mötərizədə yazılır: `[obyekt mesaj]`. Arqumentlər adın hissələri arasında gəlir, ona görə çağırış cümlə kimi oxunur: `[text stringByReplacingOccurrencesOfString:@\"a\" withString:@\"b\"]`."
      },
      "points": [
        {
          "az": "`[name uppercaseString]` — arqumentsiz mesaj."
        },
        {
          "az": "`[name hasPrefix:@\"Ay\"]` — bir arqumentli."
        },
        {
          "az": "Mesajlar iç-içə yazıla bilər: `[[NSString alloc] initWithFormat:...]`."
        },
        {
          "az": "`nil`-ə mesaj göndərmək xəta deyil — sadəcə `nil`/0 qaytarır."
        }
      ],
      "code": "NSString *city = @\"baku\";\nNSString *upper = [city uppercaseString];\nNSString *full = [NSString stringWithFormat:@\"%@, %@\", upper, @\"AZ\"];\nBOOL ok = [full hasPrefix:@\"BA\"];\nNSLog(@\"%@ %d %lu\", full, ok, (unsigned long)[full length]);\n// BAKU, AZ 1 8"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər: @interface və @implementation"
      },
      "simple": {
        "az": "Sinif iki hissədə yazılır: `@interface` (adətən `.h` faylında) nə olduğunu elan edir, `@implementation` (`.m` faylında) necə işlədiyini yazır. `@property` xassəni və onun getter/setter metodlarını avtomatik yaradır."
      },
      "points": [
        {
          "az": "`-` ilə başlayan metod obyekt metodudur, `+` ilə başlayan — sinif metodu."
        },
        {
          "az": "`@property (nonatomic, copy) NSString *owner;` — `self.owner` ilə istifadə olunur."
        },
        {
          "az": "Obyekt yaratmaq: `[[Account alloc] init]` və ya `[Account new]`."
        },
        {
          "az": "`self` — cari obyekt, `super` — üst sinif."
        }
      ],
      "code": "@interface Account : NSObject\n@property (nonatomic, copy) NSString *owner;\n@property (nonatomic) double balance;\n- (void)deposit:(double)amount;\n@end\n\n@implementation Account\n- (void)deposit:(double)amount {\n    if (amount > 0) self.balance += amount;\n}\n@end\n\n// istifadə:\nAccount *acc = [Account new];\nacc.owner = @\"Aysel\";\n[acc deposit:150];\nNSLog(@\"%@: %.1f\", acc.owner, acc.balance); // Aysel: 150.0"
    },
    {
      "id": "init",
      "title": {
        "az": "Konstruktorlar (init)"
      },
      "simple": {
        "az": "Obyekt iki addımda yaranır: `alloc` yaddaş ayırır, `init` onu hazırlayır. Öz `init` metodunuzu yazanda əvvəl `[super init]` çağırılmalı və nəticə yoxlanmalıdır. `instancetype` metodun öz sinfinin obyektini qaytardığını göstərir."
      },
      "points": [
        {
          "az": "Şablon: `self = [super init]; if (self) { ... } return self;`."
        },
        {
          "az": "Adlandırma ənənəsi: `initWithOwner:balance:`."
        },
        {
          "az": "Rahatlıq üçün sinif metodu: `+ (instancetype)accountWithOwner:`."
        }
      ],
      "code": "@implementation Account\n- (instancetype)initWithOwner:(NSString *)owner balance:(double)balance {\n    self = [super init];\n    if (self) {\n        _owner = [owner copy];\n        _balance = balance;\n    }\n    return self;\n}\n@end\n\nAccount *acc = [[Account alloc] initWithOwner:@\"Murad\" balance:100];"
    },
    {
      "id": "collections",
      "title": {
        "az": "Kolleksiyalar"
      },
      "simple": {
        "az": "Foundation kolleksiyaları yalnız obyektləri saxlayır, ona görə ədədlər `@42` sintaksisi ilə `NSNumber`-ə bükülür. Dəyişməz (`NSArray`, `NSDictionary`) və dəyişkən (`NSMutableArray`...) versiyaları ayrıdır. Literallar yazını qısaldır."
      },
      "points": [
        {
          "az": "Massiv: `NSArray *a = @[@1, @2, @3];` — `a[0]`, `a.count`."
        },
        {
          "az": "Lüğət: `NSDictionary *d = @{@\"Aysel\": @24};` — `d[@\"Aysel\"]`."
        },
        {
          "az": "`NSMutableArray`: `addObject:`, `removeObjectAtIndex:`."
        },
        {
          "az": "Gəzmək: `for (NSString *s in array) { ... }` (fast enumeration)."
        }
      ],
      "code": "NSMutableArray *cities = [@[@\"Baku\", @\"Ganja\"] mutableCopy];\n[cities addObject:@\"Shaki\"];\nfor (NSString *c in cities) {\n    NSLog(@\"Şəhər: %@\", c);\n}\nNSDictionary *ages = @{@\"Aysel\": @24, @\"Murad\": @31};\nNSInteger murad = [ages[@\"Murad\"] integerValue];\nNSLog(@\"%lu şəhər, Murad %ld yaşında\", (unsigned long)cities.count, (long)murad);"
    },
    {
      "id": "blocks",
      "title": {
        "az": "Bloklar"
      },
      "simple": {
        "az": "Blok Objective-C-nin anonim funksiyasıdır (closure): `^` işarəsi ilə yazılır və ətrafdakı dəyişənləri \"tuta\" bilər. Asinxron iş, animasiyalar və kolleksiyalarla iş üçün çox istifadə olunur."
      },
      "points": [
        {
          "az": "`int (^square)(int) = ^(int x) { return x * x; };` → `square(7)`."
        },
        {
          "az": "`__block` ilə işarələnmiş dəyişəni blok dəyişə bilər."
        },
        {
          "az": "`enumerateObjectsUsingBlock:` — kolleksiyanı blokla gəzmək."
        },
        {
          "az": "Blokda `self`-i güclü tutmaq yaddaş sızmasına səbəb ola bilər — `__weak` istifadə edin."
        }
      ],
      "code": "int (^square)(int) = ^(int x) { return x * x; };\nNSLog(@\"%d\", square(7)); // 49\n\n__block NSInteger total = 0;\nNSArray *nums = @[@1, @2, @3, @4];\n[nums enumerateObjectsUsingBlock:^(NSNumber *n, NSUInteger i, BOOL *stop) {\n    total += n.integerValue;\n}];\nNSLog(@\"Cəm: %ld\", (long)total); // Cəm: 10"
    },
    {
      "id": "protocols",
      "title": {
        "az": "Protokollar və delegat"
      },
      "simple": {
        "az": "Protokol \"bu metodları tətbiq edəcəyəm\" müqaviləsidir — Java-dakı interfeys kimi. Apple çərçivələrində delegat (delegate) nümunəsi geniş yayılıb: obyekt hadisə baş verəndə bunu öz delegatına xəbər verir (məsələn, cədvəldə sətir seçiləndə)."
      },
      "points": [
        {
          "az": "`@protocol Downloader <NSObject> - (void)didFinish:(NSData *)data; @end`."
        },
        {
          "az": "`@optional` metodları tətbiq etmək məcburi deyil."
        },
        {
          "az": "Sinif protokolu qəbul edir: `@interface ViewController : UIViewController <UITableViewDelegate>`."
        },
        {
          "az": "Delegat xassəsi `weak` olmalıdır: `@property (weak) id<Downloader> delegate;`."
        }
      ],
      "code": "@protocol TimerDelegate <NSObject>\n- (void)timerDidFinish:(NSString *)name;\n@optional\n- (void)timerDidTick:(NSInteger)secondsLeft;\n@end\n\n@interface Timer : NSObject\n@property (nonatomic, weak) id<TimerDelegate> delegate;\n- (void)finish;\n@end\n\n@implementation Timer\n- (void)finish {\n    [self.delegate timerDidFinish:@\"çay\"];\n}\n@end"
    },
    {
      "id": "memory",
      "title": {
        "az": "Yaddaş idarəsi: ARC"
      },
      "simple": {
        "az": "Objective-C obyektləri istinad sayğacı (reference counting) ilə idarə olunur: neçə yer obyektə \"sahib\"dirsə, sayğac odur; sıfıra düşəndə obyekt silinir. ARC (Automatic Reference Counting) bu sayğacı kompilyasiya zamanı avtomatik idarə edir. Əsas təhlükə: iki obyekt bir-birini güclü tutursa (retain cycle), heç biri silinmir."
      },
      "points": [
        {
          "az": "`strong` (standart) — sahiblik; `weak` — sahiblik yox, obyekt silinəndə avtomatik `nil` olur."
        },
        {
          "az": "Delegatlar və valideynə istinadlar `weak` olmalıdır."
        },
        {
          "az": "Bloklarda: `__weak typeof(self) weakSelf = self;`."
        },
        {
          "az": "Xcode-un Instruments → Leaks aləti sızmaları tapır."
        }
      ],
      "code": "@interface Parent : NSObject\n@property (nonatomic, strong) NSMutableArray *children; // sahiblik\n@end\n\n@interface Child : NSObject\n@property (nonatomic, weak) Parent *parent; // weak: retain cycle yoxdur\n@end\n\n// Blokda self-i zəif tutmaq:\n__weak typeof(self) weakSelf = self;\nself.onDone = ^{\n    [weakSelf reloadData];\n};"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
