// Code examples shown on the front page (src/pages/index.astro).

export const httpExample = `/// Demonstrates composing multiple HTTP middleware
/// via \`with\` clauses. Stacks base URL, default
/// headers, retry, circuit breaker, and logging.
/// Each \`with\` wraps the
/// preceding block. The \`Http\` and \`Logger\` effects
/// propagate to \`main\` and are handled automatically
/// via their default handlers. Relative paths are
/// resolved against the base URL; absolute URLs
/// bypass it.
def main(): Unit \\ { Clock, Http, Logger, IO } =
    let defaultHeaders = Map#{
        "Accept"        => List#{"application/json"},
        "Authorization" => List#{"Bearer tok123"}
    };
    run {
        let urls = List#{"/api/users", "/api/posts"};
        foreach (url <- urls) {
            match Http.get(url) {
                case Ok(res) => println("\${url} -> \${status(res)}")
                case Err(err) => println("\${url} -> \${err}")
            }
        };
        match Http.get("https://notfound.flix.dev/") {
            case Ok(res) => println("notfound -> \${status(res)}")
            case Err(err) => println("notfound -> \${err}")
        }
    } with Http.withBaseUrl("https://flix.dev")
      with Http.withDefaultHeaders(defaultHeaders)
      with Http.withRetry(
        Retry.linear(maxRetries = 2, delay = milliseconds(100)))
      with Http.withCircuitBreaker(
        failureThreshold = 3, cooldown = seconds(5))
      with Http.withLogging`;

export const adtExample = `enum Shape {
    case Circle(Int32),
    case Square(Int32),
    case Rectangle(Int32, Int32)
}

def area(s: Shape): Int32 = match s {
    case Shape.Circle(r)       => 3 * (r * r)
    case Shape.Square(w)       => w * w
    case Shape.Rectangle(h, w) => h * w
}`;

export const recordExample = `def origin(): (Int32, Int32) = (0, 0)

def oneByOne():  {w = Int32, h = Int32} = {w = 1, h = 1}

def twoByFour(): {w = Int32, h = Int32} = {w = 2, h = 4}

def area(rect: {w = Int32, h = Int32 | r}): Int32 =
    rect#w * rect#h

def f(): Int32 = area({h = 1, color = "Blue", w = 2})`;

export const purityExample = `/// A pure function is annotated with \`\\ {}\`.
def inc1(x: Int32): Int32 \\ {} = x + 1

/// An impure function is annotated with \`\\ IO\`.
def inc2(x: Int32): Int32 \\ IO =
    println("x = \${x}");
    x + 1

def f(): Int32 \\ IO =     // f is impure
    let r1 = inc1(123);   // pure
    let r2 = inc2(456);   // impure
    r1 + r2               // pure`;

export const polyEffectsExample = `///
/// The purity of \`map\` depends on the purity of \`f\`.
///
def map(f: a -> b \\ ef, l: List[a]): List[b] \\ ef =
    match l {
        case Nil     => Nil
        case x :: xs => f(x) :: map(f, xs)
    }`;

export const effectsExample = `import java.time.LocalDateTime

eff HourOfDay {
    def getCurrentHour(): Int32
}

def greeting(): String \\ {HourOfDay} =
    let h = HourOfDay.getCurrentHour();
    if (h <= 12) "Good morning"
    else if (h <= 18) "Good afternoon"
    else "Good evening"

def main(): Unit \\ IO =
    run {
        println(greeting())
    } with handler HourOfDay {
        def getCurrentHour(_, resume) =
            let dt = LocalDateTime.now();
            resume(dt.getHour())
    }`;

export const libraryEffectsExample = `use Fs.FileRead
use Sys.Env
use Time.Clock
use Time.TimeUnit

/// The \`Clock\`, \`Env\`, \`FileRead\`, and \`Logger\`
/// effects all have default handlers, hence \`main\`
/// requires no explicit handlers.
def main(): Unit \\ { Clock, Env, FileRead, Logger } =
    let ts = Clock.currentTime(TimeUnit.Milliseconds);
    let os = Env.getOsName();
    Logger.info("Timestamp: \${ts}");
    Logger.info("Operating System: \${os}");
    match FileRead.read("data.txt") {
        case Ok(content) => Logger.info("Read: \${content}")
        case Err(err)    => Logger.warn("Error: \${err}")
    }`;

export const regionExample = `///
/// We can implement a *pure* \`sort\` function which
/// internally converts an immutable list to an array,
/// sorts the array in-place, and then converts it
/// back to an immutable list.
///
def sort(l: List[a]): List[a] \\ {} with Order[a] =
    region r {
        List.toArray(r,l) !> Array.sort |> Array.toList
    }

///
/// We can also write a *pure* \`toString\` function which
/// internally uses a mutable StringBuilder.
///
def toString(l: List[a]): String with ToString[a] =
    region r {
        let sb = StringBuilder.empty(r);
        foreach (x <- l) {
            StringBuilder.appendString("\${x} :: ", sb)
        };
        StringBuilder.appendString("Nil", sb);
        StringBuilder.toString(sb)
    }`;

export const structsExample = `struct Person[r] {
    name: String,
    mut age: Int32
}

mod Person {
    /// Creates a fresh \`Person\` in the region \`rc\`.
    pub def mkPerson(name: String, rc: Region[r]): Person[r] \\ Write[r] =
        new Person @ rc { name = name, age = 0 }

    /// Increments the age of the given person \`p\`.
    pub def birthday(p: Person[r]): Unit \\ { Read[r], Write[r] } =
        p->age = p->age + 1

    /// Returns a description of the given person \`p\`.
    pub def describe(p: Person[r]): String \\ Read[r] =
        "\${p->name} is \${p->age} years old"
}`;

export const purityReflectionExample = `///
/// We can inspect the purity of a function argument.
///
def inspect(f: a -> b \\ ef): Unit \\ IO =
    match purityOf(f) {
        case Purity.Pure(_)   => println("f is pure")
        case Purity.Impure(_) => println("f is not pure")
    }

///
/// We can use purity information to safely switch between
/// sequential and parallel evaluation. In this case, if f
/// is pure then perform the map operation in parallel.
///
def map(f: a -> b \\ ef, v: Vector[a]): Vector[b] \\ ef =
    match purityOf(f) {
        case Purity.Pure(g)   => parMap(g, v)
        case Purity.Impure(g) => seqMap(g, v)
    }`;

export const parallelismExample = `///
/// A parallel implementation of the List.map function.
///
def parMap(f: a -> b, l: List[a]): List[b] = match l {
    case Nil     => Nil
    case x :: xs =>
        // Evaluate f(x) and parMap(f, xs) in parallel.
        par (r <- f(x); rs <- parMap(f, xs))
            yield r :: rs
}`;

export const concurrencyExample = `def main(): Unit \\ { Chan, NonDet, IO } =
    region rc {
        // A channel which can buffer one message.
        let (tx, rx) = Channel.buffered(1);
        spawn say("Meow!", tx) @ rc; // thread 1
        spawn say("Woof!", tx) @ rc; // thread 2
        Channel.recv(rx) |> println
    } // Execution is blocked until both threads finish.

/// Sends the string s on the given channel tx.
def say(s: String, tx: Sender[String]): Unit \\ Chan =
    Channel.send(s, tx)`;

export const traitsExample = `trait Eq[a] {
    pub def eq(x: a, y: a): Bool
    pub def neq(x: a, y: a): Bool = not Eq.eq(x, y)
}

instance Eq[(a1, a2)] with Eq[a1], Eq[a2] {
    pub def eq(t1: (a1, a2), t2: (a1, a2)): Bool =
        let (x1, x2) = t1;
        let (y1, y2) = t2;
        x1 == y1 and x2 == y2
}`;

export const hktExample = `trait Foldable[t : Type -> Type] {

    ///
    /// Left-associative fold of a structure.
    ///
    pub def foldLeft(f: (b, a) -> b \\ ef, s: b, t: t[a]): b \\ ef

    ///
    /// Right-associative fold of a structure.
    ///
    pub def foldRight(f: (a, b) -> b \\ ef, s: b, t: t[a]): b \\ ef

}`;

export const associatedTypesExample = `trait Coll[a] {

    /// The element type of the collection.
    type Elm

    /// Converts the collection to a list of its elements.
    pub def toList(coll: a): List[Coll.Elm[a]]
}

instance Coll[Map[k, v]] {
    type Elm = (k, v)

    pub def toList(m: Map[k, v]): List[(k, v)] = ???
}`;

export const associatedEffectsExample = `trait Coll[a] {

    /// The element type of the collection.
    type Elm

    /// The effect associated with the collection.
    type Aef: Eff

    /// Converts the collection to a list of its elements.
    pub def toList(coll: a): List[Coll.Elm[a]] \\ Coll.Aef[a]
}

instance Coll[MutMap[k, v, r]] {
    type Elm = (k, v)
    type Aef = Read[r]

    pub def toList(m: MutMap[k, v, r]): List[(k, v)] \\ Read[r] = ???
}`;

export const monadicForExample = `def divide(x: Int32, y: Int32): Option[Int32] =
    if (y == 0) None else Some(x / y)

def f(): Option[Int32] =
    forM (
        x <- divide(5, 2);
        y <- divide(x, 8);
        z <- divide(9, y)
    ) yield x + y + z`;

export const applicativeForExample = `def validateUser(s: String): Validation[Err, String] = ???

def validatePass(s: String): Validation[Err, String] = ???

def conn(u: String, p: String): Validation[Err, Connection] =
    forA (
        user <- validateUser(u);
        pass <- validatePass(p)
    ) yield Connection(user, pass)`;

export const jsonExample = `use Util.Json
use Util.Json.FromJson
use Util.Json.JsonError

enum Person(String, Int32)

instance FromJson[Person] {
    pub def fromJson(j: Json): Result[JsonError, Person] =
        forM (
            name <- FromJson.decodeAtKey("name", j);
            age  <- FromJson.decodeAtKey("age", j)
        ) yield Person.Person(name, age)
}

/// Decodes a JSON array of people. For example, the input
///   [{"name": "Ada", "age": 28},
///    {"name": "Alan", "age": "31"}]
/// fails with: type mismatch: expected Int32 at /1/age
def decodePeople(s: String): Result[JsonError, List[Person]] =
    Json.decode(s)`;

export const javaInteropExample = `import java.io.File
import java.io.FileWriter
import java.io.IOException

def main(): Unit \\ IO =
    let f = new File("foo.txt");
    try {
        let w = new FileWriter(f);
        w.append("Hello World\\n");
        w.close()
    } catch {
        case _: IOException =>
            println("Unable to write file")
    }`;

export const terminationExample = `enum Tree[a] {
    case Leaf(a)
    case Node(Tree[a], Tree[a])
}

/// The compiler verifies that \`size\` is structurally
/// recursive and hence terminates on all inputs.
@Terminates
def size(t: Tree[Int32]): Int32 = match t {
    case Tree.Leaf(_)    => 1
    case Tree.Node(l, r) => size(l) + size(r)
}

/// The compiler also verifies that the recursive
/// call in \`last\` is in tail position.
@Terminates @Tailrec
def last(l: List[a]): Option[a] = match l {
    case Nil      => None
    case x :: Nil => Some(x)
    case _ :: rs  => last(rs)
}`;

export const testExample = `use Assert.{assertEq, assertErr}

def divide(x: Int32, y: Int32): Result[String, Int32] =
    if (y == 0) Err("Division by zero") else Ok(x / y)

@Test
def testDivide01(): Unit \\ Assert =
    assertEq(expected = Ok(5), divide(10, 2))

@Test
def testDivide02(): Unit \\ Assert =
    assertErr(divide(10, 0))`;

// Neither this nor the two that follow are Flix, so the home page renders them
// with PlainSnippet: CodeSnippet only knows the Flix grammar and would colour
// terminal output and TOML as if they were code.
export const testOutput = `Running 2 tests...

   PASS  testDivide01 1.4ms
   PASS  testDivide02 0.3ms

Passed: 2, Failed: 0. Skipped: 0. Elapsed: 2.1ms.`;

export const manifestExample = `[package]
version = "0.1.0"
flix    = "0.82.2"

[dependencies]
"github:flix/museum-clerk" = { version = "2.1.3", mount = "clerk" }

[mvn-dependencies]
"org.apache.commons:commons-lang3" = "3.12.0"`;

export const manifestOutput = `Found 'flix.toml'. Checking dependencies...
Resolving Flix dependencies...
  Downloading \`flix.toml\` from \`flix/museum-clerk\` (v2.1.3)... OK.
Downloading Flix dependencies...
  Downloading \`package.fpkg\` from \`flix/museum-clerk\` (v2.1.3)... OK.
Resolving Maven dependencies...
  Adding \`org.apache.commons:commons-lang3' (v3.12.0).
  Running Maven dependency resolver.
Downloading external jar dependencies...
Dependency resolution completed.`;

// The two blocks of the Supply-Chain Security row: the dependency as the
// manifest above declares it, with no security setting, and an E3685 error
// for an unchecked cast in it under the default 'plain' security context. The
// error follows the format in SafetyError.scala but was written by hand, not
// captured from a compiler run. It is cut down to its first lines, and the
// rule of dashes in the header is shortened from 80 columns to fit the code
// column.
export const securityManifest = `[dependencies]
"github:flix/museum-clerk" = { version = "2.1.3", mount = "clerk" }`;

export const securityOutput = `-- Safety Error [E3685] --------- museum-clerk-2.1.3.fpkg:src/Clerk.flix

>> Operation not permitted in 'plain' security context.

14 |     unchecked_cast(println(msg) as _ \\ {})
         ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
         not permitted`;

export const datalogExample = `def reachable(g: List[(String, Int32, String)], minSpeed: Int32): List[(String, String)] =
    let facts = inject g into Road/3;
    let rules = #{
        Path(x, y) :- Road(x, maxSpeed, y), if (maxSpeed >= minSpeed).
        Path(x, z) :- Path(x, y), Road(y, maxSpeed, z), if (maxSpeed >= minSpeed).
    };
    query facts, rules select (src, dst) from Path(src, dst) |> Foldable.toList`;

export const optimizerExample = `/// Sums \`f\` applied to every element of \`arr\`.
/// Polymorphic in \`a\`, higher-order in \`f\`, and
/// generic over the region \`r\` the array lives in.
def sumWith(f: a -> Int32, arr: Array[a, r]): Int32 \\ Read[r] =
    Array.foldLeft((acc, x) -> acc + f(x), 0, arr)

def main(): Unit \\ IO =
    region rc {
        let arr = Array#{1, 2, 3, 4, 5} @ rc;
        println(sumWith(x -> x * x, arr))
    }`;

export const optimizerBytecode = `static Result$ staticApply(int[], int, int, int);
   0: iload_2
   1: iload_1
   2: if_icmplt    9
   5: iconst_1
   6: goto         10
   9: iconst_0
  10: ifne         40         // i >= len: done
  13: aload_0
  14: iload_2
  15: iaload                  // x = arr[i], unboxed
  16: istore       4
  18: aload_0
  19: iload_1
  20: iload_2
  21: iconst_1
  22: iadd                    // i + 1
  23: iload_3                 // acc
  24: iload        4
  26: iload        4
  28: imul                    // f(x) => x * x
  29: iadd                    // acc + f(x)
  30: istore_3
  31: istore_2
  32: istore_1
  33: astore_0
  34: goto         0          // a loop, not a call
  40: iload_3                 // return acc`;
