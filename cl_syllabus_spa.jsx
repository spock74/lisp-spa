import { useState, useEffect, useMemo, useRef } from "react";
import {
  Circle, CheckCircle2, CircleDot, ChevronRight, ChevronDown, Sun, Moon,
  BookOpen, Compass, Target, Sparkles, Settings2, Search, X, RotateCcw,
  Award, TrendingUp, Filter, Bookmark, Layers, Hash, ArrowRight
} from "lucide-react";

/* ============================================================
   SYLLABUS DATA
   ============================================================ */

const SYLLABUS = [
  {
    id: 0, title: "Sanity Check",
    subtitle: "Foundations to verify before starting",
    time: "A few hours",
    blurb: "Don't skip — these are the things that, if shaky, will compound into confusion later. Test yourself in the REPL.",
    modules: [
      {
        id: "0.1", title: "Primitives Review",
        tags: ["core"],
        time: "~2h",
        goal: "Confirm that the substrate is solid: evaluation rules, the symbol/value/function trio, the equality predicates, and the binding constructs.",
        concepts: [
          { name: "Special operators vs functions vs macros", explanation: "Functions evaluate all arguments before invocation. Special operators (about 25 of them) have custom evaluation rules — IF doesn't evaluate the unchosen branch. Macros transform code at compile time, then the result is evaluated." },
          { name: "The seven primary special operators", explanation: "QUOTE, IF, SETQ, LAMBDA/FUNCTION, LET, PROGN, BLOCK/RETURN-FROM. Almost everything else is built from these (sometimes via macros)." },
          { name: "NIL collapse", explanation: "NIL is simultaneously the empty list (), the symbol NIL, and false. T is true. This single conflation underlies most idiomatic CL list code — empty-list tests are also boolean tests." },
          { name: "Symbol vs string vs keyword", explanation: "FOO is a symbol (interned, has identity). \"FOO\" is a string (data). :FOO is a keyword (a self-evaluating symbol in the KEYWORD package, used as a tag/option). Mix them up and APIs get confusing." },
          { name: "'foo vs #'foo vs (function foo)", explanation: "'foo is the symbol foo. #'foo is the function bound to foo (sugar for (function foo)). The distinction matters because CL has separate function and value namespaces (Lisp-2)." },
          { name: "Closures via LET", explanation: "(let ((x 1)) (lambda () x)) returns a function that closes over x. The lexical environment is captured by reference — multiple closures can share state." },
          { name: "Tail position semantics", explanation: "Unlike Scheme, CL doesn't mandate tail-call optimization. SBCL does it in many cases but not all (handlers, special variables). Don't rely on TCO for correctness; use LOOP or DOTIMES for unbounded iteration." },
          { name: "EQ / EQL / EQUAL / EQUALP", explanation: "EQ is identity (pointer-ish). EQL is EQ + same numbers/characters. EQUAL is EQL + structural equality on lists/strings. EQUALP is EQUAL + case-insensitive strings, numeric type coercion. Pick the strictest one that works." }
        ],
        exercises: [
          { difficulty: "easy", title: "Predict the value",
            description: "In the REPL, predict before evaluating: (let ((x 1)) (let ((x 2) (y x)) y)). If you got 1, you understand parallel binding. Now do (let ((x 1)) (let* ((x 2) (y x)) y))." },
          { difficulty: "standard", title: "Equality matrix",
            description: "Build a small table: for each pair from {1, 1.0, 'a, \"a\", (1 2), (1 2)}, mark which of EQ/EQL/EQUAL/EQUALP returns T. Predict before testing." },
          { difficulty: "stretch", title: "Closure puzzle",
            description: "Write a function MAKE-COUNTER that returns a closure incrementing a private counter. Then write MAKE-COUNTER-PAIR returning two closures that share the same counter. Verify both increment the same state." }
        ],
        resources: ["Seibel, Practical Common Lisp ch. 2-4 (free at gigamonkeys.com)"]
      }
    ]
  },
  {
    id: 1, title: "Idiomatic Common Lisp",
    subtitle: "Stop writing Scheme-with-extra-parens",
    time: "3-4 weeks",
    blurb: "The goal of this phase is to start writing CL that a 1995 Lisper would recognize as idiomatic, not as a port from another language.",
    modules: [
      {
        id: "1.1", title: "The Evaluator Model",
        tags: ["core"],
        time: "3-4h",
        goal: "Internalize what the evaluator actually does, including the four-times model: read time, compile time, load time, execute time.",
        concepts: [
          { name: "Form taxonomy", explanation: "Every form is one of: a self-evaluating object (number, string, keyword), a symbol (looked up in the lexical or dynamic env), a list (function call, special form, or macro form). The evaluator dispatches on the first element of a list." },
          { name: "EVAL-WHEN", explanation: "Controls when a top-level form runs. (eval-when (:compile-toplevel :load-toplevel :execute) ...) makes the form run during file compilation, on load, and in the REPL. Critical for macros that expand into other macros." },
          { name: "Read time", explanation: "The reader converts text into Lisp objects. Reader macros (', `, ,, #) run here. Anything that needs to influence parsing must run at read time." },
          { name: "Compile time", explanation: "The compiler walks the read forms, expands macros, generates code. DEFMACRO bodies execute at compile time when the macro is invoked." },
          { name: "Load time", explanation: "When a fasl (compiled file) is loaded, top-level forms execute in order. DEFVAR initializers, DEFUN registrations, DEFCLASS class creation all happen here." },
          { name: "REPL history variables", explanation: "* ** *** are the last three return values. - is the form being evaluated. + ++ +++ are the last three forms. Useful for chaining experiments without naming things." }
        ],
        exercises: [
          { difficulty: "easy", title: "REPL history",
            description: "Evaluate (* 6 7), then (+ * 1), then (list * **). Predict each result first." },
          { difficulty: "standard", title: "Time-travel macro",
            description: "Write (defmacro show-time () (format t \"compile-time: ~a~%\" (get-universal-time))). Compile a file containing (show-time) and a regular (format t \"runtime: ~a~%\" (get-universal-time)). Note the timestamp difference." },
          { difficulty: "stretch", title: "Three-stage tracer",
            description: "Build (defmacro show-when (label &body body) ...) that prints LABEL at compile time, at load time, AND at runtime — using EVAL-WHEN to access all three. Compile to a fasl, load it in a fresh image, observe the order." }
        ],
        resources: ["Practical Common Lisp ch. 4", "HyperSpec section 3.1"]
      },
      {
        id: "1.2", title: "Symbols and Packages",
        tags: ["core"],
        time: "4-5h",
        goal: "Stop fighting the package system. Once you understand symbols are first-class with five cells, packages stop being mysterious.",
        concepts: [
          { name: "What a symbol actually is", explanation: "A symbol is a structured object with a name (string), a home package (or nil), a value cell (for variables), a function cell (for functions and macros), and a property list. Lisp-2 nature comes from value cell ≠ function cell." },
          { name: "Packages as namespaces", explanation: "A package maps strings to symbols. INTERN looks up or creates a symbol in a package. Two symbols with the same name in different packages are distinct objects." },
          { name: "Single vs double colon", explanation: "PKG:SYMBOL accesses an exported symbol. PKG::SYMBOL accesses any symbol, exported or not. Use double colon only when you must — it's a deliberate violation of the API boundary." },
          { name: ":use vs :import-from vs :local-nicknames", explanation: ":use makes all exports of another package directly accessible (legacy, often causes conflicts). :import-from is targeted. :local-nicknames (modern, since ~2015) lets you alias packages within yours: (:local-nicknames (#:str #:cl-strings))." },
          { name: "Uninterned symbols", explanation: "#:foo creates a fresh symbol with no package. GENSYM does the same with a unique name. Used in macros to avoid variable capture." },
          { name: "DEFPACKAGE and IN-PACKAGE", explanation: "DEFPACKAGE defines a package; IN-PACKAGE switches the reader's current package. Convention: every file starts with (in-package #:my-package)." }
        ],
        exercises: [
          { difficulty: "easy", title: "Symbol introspection",
            description: "Pick a symbol like 'CAR. Use SYMBOL-NAME, SYMBOL-PACKAGE, SYMBOL-FUNCTION, BOUNDP, FBOUNDP. Predict each result first." },
          { difficulty: "standard", title: "Two-package project",
            description: "Make a project with two packages PARSER and EVALUATOR. EVALUATOR uses :local-nicknames to refer to PARSER as P. Export only what's needed. Verify P:PARSE works from EVALUATOR but PARSER:INTERNAL-FN does not." },
          { difficulty: "stretch", title: "Resolve a conflict",
            description: "Create a deliberate name collision: both PARSER and ANOTHER-PARSER export FOO, and EVALUATOR uses both. Use :shadowing-import-from to choose one. Then write a function that explicitly references the other one via PKG:FOO." }
        ],
        resources: ["Practical Common Lisp ch. 21", "Cookbook → Packages"]
      },
      {
        id: "1.3", title: "The Reader",
        tags: ["core", "macros"],
        time: "3-4h",
        goal: "Understand that the parser is programmable and that macro characters are first-class.",
        concepts: [
          { name: "READ", explanation: "The CL reader converts text on a stream into Lisp objects. It's exposed as the function READ — you can call it directly, write your own preprocessors, or replace pieces via the readtable." },
          { name: "Standard reader macros", explanation: "' = QUOTE, ` = QUASIQUOTE, , and ,@ inside backquote, #' = FUNCTION, #( = vector literal, #p = pathname, #: = uninterned symbol, #+/#- = read-time conditionals, #| ... |# = block comment, #\\ = character, #x/#b/#o = number radix, #nA = array, #=/## = circular references." },
          { name: "Dispatching macro characters", explanation: "# is a dispatching character: the reader reads one more character to decide what to do. You can install your own dispatch handlers via SET-DISPATCH-MACRO-CHARACTER." },
          { name: "Read-time conditionals", explanation: "#+sbcl form is read only if :sbcl is in *features*. #-sbcl is the negation. Used for implementation-portable code. Can combine: #+(and sbcl unix) form." },
          { name: "*READTABLE*", explanation: "The current readtable is a special variable. Bind it dynamically to enable scoped reader extensions (use named-readtables to avoid polluting the global one)." }
        ],
        exercises: [
          { difficulty: "easy", title: "Reader spelunking",
            description: "Type these into the REPL and predict the result before each: '(1 2), `(1 ,(+ 1 1) 3), `(1 ,@(list 2 3) 4), #(1 2 3), #\\Newline, #+sbcl :on-sbcl #-sbcl :elsewhere." },
          { difficulty: "standard", title: "Hash-table literal",
            description: "Write a reader macro #h(:a 1 :b 2) that reads as a hash table. Install it via SET-DISPATCH-MACRO-CHARACTER on #\\h after #. Test that it round-trips: (read-from-string (princ-to-string (eval (read-from-string \"#h(:a 1)\")))) won't be equal — explain why." },
          { difficulty: "stretch", title: "Scoped readtable",
            description: "Wrap your #h macro in a named-readtable (using the named-readtables library). Verify that loading your file doesn't affect downstream code that doesn't import the readtable." }
        ],
        resources: ["HyperSpec section 2.4", "named-readtables on GitHub", "Cookbook → Reader macros"]
      },
      {
        id: "1.4", title: "The Type System (intro)",
        tags: ["core", "types"],
        time: "3h",
        goal: "Read and write type specifiers fluently. Deep performance work comes in Phase 5.",
        concepts: [
          { name: "Atomic type specifiers", explanation: "Symbols naming a type: INTEGER, STRING, SYMBOL, FUNCTION, NULL, T (everything), NIL (nothing). T and NIL are both type names and values — context disambiguates." },
          { name: "Compound type specifiers", explanation: "Lists like (integer 0 100), (simple-array single-float (10 10)), (or null string), (and number (not integer)), (member :red :green :blue). Composable algebra of types." },
          { name: "SATISFIES types", explanation: "(satisfies primep) is the type of all values for which PRIMEP returns true. Most expressive, least useful for the compiler — it can't reason about it. Use sparingly." },
          { name: "TYPEP and SUBTYPEP", explanation: "(typep x 'integer) checks at runtime. (subtypep 'fixnum 'integer) tells you if one type is a subset of another, returning two values: the answer and a certainty flag. The certainty flag matters." },
          { name: "DEFTYPE", explanation: "Define your own type aliases: (deftype probability () '(real 0 1)). Can be parameterized: (deftype list-of (elem) `(satisfies ,(lambda (x) (every (typep ?elem) x))))." },
          { name: "CHECK-TYPE", explanation: "(check-type x integer) signals a TYPE-ERROR with a STORE-VALUE restart, allowing interactive correction. Cleaner than manual ASSERT for argument validation." }
        ],
        exercises: [
          { difficulty: "easy", title: "Probability type",
            description: "Define (deftype probability () '(real 0 1)). Write a function MULTIPLY-PROBS that takes two probabilities and returns one. Use CHECK-TYPE on each argument." },
          { difficulty: "standard", title: "Tagged-union ADT",
            description: "Use (deftype shape () '(or circle rectangle triangle)) backed by structures or classes. Write AREA dispatching on the type via TYPECASE. Compare the ergonomics to Rust enums." },
          { difficulty: "stretch", title: "Parameterized type",
            description: "Define (deftype matrix (rows cols) ...) for a fixed-shape DOUBLE-FLOAT 2D simple-array. Use it in a function declaration. Then write a function that fails type-check and observe the SBCL warning at compile time." }
        ],
        resources: ["Practical Common Lisp ch. 8", "HyperSpec ch. 4"]
      },
      {
        id: "1.5", title: "Sequences, Hash Tables, Arrays",
        tags: ["core"],
        time: "4-5h",
        goal: "Know the standard library well enough to stop reaching for MAPCAR for everything.",
        concepts: [
          { name: "Sequence functions", explanation: "MAP, REDUCE, FIND, POSITION, REMOVE, COUNT, SOME, EVERY, NOTANY, NOTEVERY, SUBSEQ, REPLACE, FILL, SORT, STABLE-SORT, MERGE, SEARCH, MISMATCH. They work on both lists and vectors uniformly." },
          { name: "Universal keyword args", explanation: ":key (extract a value before comparing), :test (the comparison function), :test-not (negation), :from-end, :start, :end, :count. Once you know them, you know all sequence functions." },
          { name: "Vectors with fill pointers", explanation: "(make-array 10 :fill-pointer 0 :adjustable t) gives you a Java-ArrayList equivalent. VECTOR-PUSH and VECTOR-PUSH-EXTEND grow it." },
          { name: "Hash tables", explanation: "(make-hash-table :test 'equal) — the test determines key comparison. Iterate with MAPHASH or LOOP's :being :the :hash-keys/:hash-values. GETHASH returns two values: the value and a present-flag." },
          { name: "Multidimensional arrays", explanation: "(make-array '(10 10) :element-type 'double-float). AREF for indexed access, ROW-MAJOR-AREF when iterating linearly. Specialized arrays (with :element-type) avoid boxing — critical for numerics." }
        ],
        exercises: [
          { difficulty: "easy", title: "Find with :key",
            description: "Given a list of plists like '((:name \"a\" :age 3) (:name \"b\" :age 5)), use FIND with :key #'(lambda (p) (getf p :age)) to find the entry with age 5. Then do the same with FIND-IF." },
          { difficulty: "standard", title: "Frequency counter, three ways",
            description: "Count character frequency in a string. Implementation 1: LOOP with COLLECT/SUM. Implementation 2: REDUCE building a sorted alist. Implementation 3: hash table. Compare clarity and pick the one you'd ship." },
          { difficulty: "stretch", title: "Specialized matrix transpose",
            description: "Write TRANSPOSE for a (simple-array double-float (* *)). Use ROW-MAJOR-AREF for the inner loop. Compare timing (with TIME) against a generic version on a 1000×1000 matrix." }
        ],
        resources: ["Practical Common Lisp ch. 11-12", "Cookbook → Data structures"]
      },
      {
        id: "1.6", title: "Iteration: LOOP and Iterate",
        tags: ["core"],
        time: "4-5h",
        goal: "Read LOOP fluently — you'll see it everywhere — and know when to switch to ITERATE for anything complex.",
        concepts: [
          { name: "LOOP basic clauses", explanation: "(loop for i from 1 to 10 collect (* i i)) — for/as starts a variable iteration. Range: from/to/below/downfrom. Sequences: in (lists), on (cdrs of lists), across (vectors), being (hash tables)." },
          { name: "LOOP accumulators", explanation: "collect (list), append (flatten one level), nconc (destructive append), sum, count, maximize, minimize, thereis (returns first truthy), always, never. They terminate the loop early when applicable." },
          { name: "LOOP control flow", explanation: "when/unless/if as guard clauses. initially/finally for setup/teardown. while/until for early termination. do for arbitrary forms." },
          { name: "ITERATE", explanation: "A lispier alternative — uses normal sexpr syntax instead of LOOP's pseudo-English. Extensible (you can define your own iteration drivers). Trade-off: slightly slower compile (it code-walks)." },
          { name: "Lower-level iteration", explanation: "DOLIST, DOTIMES, DO, DO* for cases where LOOP feels too heavy. MAPC/MAPCAR/MAPCAN for functional-style. REDUCE for accumulation." }
        ],
        exercises: [
          { difficulty: "easy", title: "Five forms of the same loop",
            description: "Sum the squares of integers 1 to 100. Implement with LOOP, with DOTIMES + a tally variable, with REDUCE, with MAPCAR + REDUCE, with a recursive helper. Pick a winner." },
          { difficulty: "standard", title: "LOOP black belt",
            description: "Write one LOOP that walks two lists in parallel, collects pairs where both are positive, sums the products, AND keeps a running maximum. Use :for, :collect, :sum, :maximize, and :when in a single form." },
          { difficulty: "stretch", title: "Custom iterate driver",
            description: "Install ITERATE. Define a custom driver (defclause-driver in-prime ...) that yields successive primes. Use it: (iter (for p in-prime) (until (> p 100)) (collect p))." }
        ],
        resources: ["On Lisp ch. on LOOP", "Iterate manual at common-lisp.net", "Practical Common Lisp ch. 22"]
      },
      {
        id: "1.7", title: "Multiple Values, Places, Destructuring",
        tags: ["core"],
        time: "3h",
        goal: "Stop forcing everything through lists when CL has better tools.",
        concepts: [
          { name: "Multiple values", explanation: "VALUES returns several at once: (values 1 2 3). MULTIPLE-VALUE-BIND captures them: (multiple-value-bind (q r) (floor 10 3) ...). Most callers see only the primary value — extras are discarded silently." },
          { name: "Places (generalized references)", explanation: "Anywhere SETF can write. (setf (gethash :k h) 1), (setf (slot-value obj 'x) 5), (setf (aref arr 0) 'a). PUSH/POP/INCF/DECF all work on places." },
          { name: "Defining new SETF expanders", explanation: "(defun nth-from-end (n list) ...) (defun (setf nth-from-end) (val n list) ...) — paired definitions let you write (setf (nth-from-end 2 lst) x). For complex cases use DEFINE-SETF-EXPANDER." },
          { name: "DESTRUCTURING-BIND", explanation: "(destructuring-bind (a (b c) &rest d) '(1 (2 3) 4 5) ...) — pattern-match a list shape into named bindings. Used heavily inside macros for argument parsing." },
          { name: "Lambda-list keywords", explanation: "&optional (with default values), &rest (collect into list), &key (named args, like Python kwargs), &aux (local bindings), &allow-other-keys. Combine carefully: order is required → &optional → &rest → &key → &aux." }
        ],
        exercises: [
          { difficulty: "easy", title: "DIVMOD",
            description: "Write (defun divmod (a b) (values (floor a b) (mod a b))). Call it three ways: only the quotient, both via MULTIPLE-VALUE-BIND, and as a list via MULTIPLE-VALUE-LIST." },
          { difficulty: "standard", title: "Custom SETF",
            description: "Define (defun (setf nth-from-end) (val n list) ...) so that (setf (nth-from-end 1 '(a b c d)) 'x) yields (a b x d). Test edge cases: index 0, index out of range." },
          { difficulty: "stretch", title: "Lambda-list trick",
            description: "Write a function that takes &key with default values computed from earlier args: (foo &key (a 1) (b (* 2 a))). Verify the dependency works. Then write the same with &aux." }
        ],
        resources: ["Practical Common Lisp ch. 6", "HyperSpec section 5.1"]
      }
    ]
  },
  {
    id: 2, title: "CLOS and Multiple Dispatch",
    subtitle: "A different axis of polymorphism",
    time: "3 weeks",
    blurb: "Coming from Rust traits or C structs, this opens a different dimension. The payoff is large.",
    modules: [
      {
        id: "2.1", title: "Classes and Slots",
        tags: ["core", "clos"],
        time: "4-5h",
        goal: "Define and use CLOS classes idiomatically.",
        concepts: [
          { name: "DEFCLASS", explanation: "(defclass node () ((id :initarg :id :accessor node-id) (label :initarg :label :accessor node-label :initform nil))). Slots are specifications, not Java-style fields." },
          { name: "Slot options", explanation: ":initarg (constructor keyword), :initform (default), :reader/:writer/:accessor (auto-generated methods), :type (declared type, advisory), :allocation :class (shared across instances), :documentation." },
          { name: "MAKE-INSTANCE", explanation: "(make-instance 'node :id 1 :label \"root\"). Initargs match :initarg declarations. SHARED-INITIALIZE / INITIALIZE-INSTANCE methods can intercept construction." },
          { name: "SLOT-VALUE and accessors", explanation: "(slot-value obj 'name) is the low-level path. Accessors (defined via :accessor) are generic functions that dispatch — preferred for polymorphism." },
          { name: "WITH-SLOTS / WITH-ACCESSORS", explanation: "(with-slots (id label) node body) binds id and label as if local — assignments mutate the slot. WITH-ACCESSORS does the same via accessor methods." },
          { name: "Class redefinition", explanation: "Redefining a class with DEFCLASS migrates existing instances. UPDATE-INSTANCE-FOR-REDEFINED-CLASS lets you customize how. Fundamental to image-based development." }
        ],
        exercises: [
          { difficulty: "easy", title: "Graph node class",
            description: "Define a NODE class with slots for ID, LABEL, PROPERTIES (a hash table), and EDGES (a list). Auto-generate accessors. Construct two nodes and inspect them." },
          { difficulty: "standard", title: "CHANGE-CLASS in flight",
            description: "Define WEIGHTED-NODE as a subclass of NODE with an extra WEIGHT slot. Create a NODE instance, then (change-class instance 'weighted-node :weight 0.5). Verify the existing slot values survived." },
          { difficulty: "stretch", title: "Class allocation semantics",
            description: "Define a class with one :allocation :instance slot and one :allocation :class slot. Create three instances. Mutate each. Demonstrate that the class slot is shared, the instance slot is not. Now redefine the class to swap the allocation modes — predict and verify what happens to existing instances." }
        ],
        resources: ["Sonya Keene, OOP in Common Lisp, ch. 1-4", "Practical Common Lisp ch. 16-17"]
      },
      {
        id: "2.2", title: "Generic Functions and Methods",
        tags: ["core", "clos"],
        time: "5h",
        goal: "Internalize multiple dispatch — methods belong to generic functions, not to classes.",
        concepts: [
          { name: "DEFGENERIC and DEFMETHOD", explanation: "(defgeneric area (shape)) declares the generic function. (defmethod area ((s circle)) ...) defines a method specialized on type CIRCLE. The dispatch looks at the runtime types of all specialized arguments." },
          { name: "Multiple dispatch", explanation: "(defmethod intersect ((a circle) (b rectangle)) ...). Dispatch considers all specializers, not just the first. Asymmetric in argument order — define both (a b) and (b a) or share via a helper." },
          { name: "EQL specializers", explanation: "(defmethod fact ((n (eql 0))) 1). Dispatch on a specific value, not a type. Useful for base cases or canonical instances." },
          { name: "CALL-NEXT-METHOD", explanation: "Inside a method, invokes the next-most-specific applicable method. Lets subclass methods extend (not override) superclass behavior." },
          { name: "Method selection rules", explanation: "Applicable methods are those whose specializers all subsume the actual arguments. They're sorted by specificity (left-to-right argument precedence). The most specific runs; CALL-NEXT-METHOD walks the chain." }
        ],
        exercises: [
          { difficulty: "easy", title: "Area dispatch",
            description: "Define classes CIRCLE, RECTANGLE, TRIANGLE. Define a generic AREA with one method per class. Test on instances of each." },
          { difficulty: "standard", title: "Symmetric intersection",
            description: "Implement INTERSECT for shape pairs: (circle circle), (circle rectangle), (rectangle rectangle). Note that (rectangle circle) should also work — implement it by delegating to the (circle rectangle) method via a single helper." },
          { difficulty: "stretch", title: "EQL specializer factory",
            description: "Implement Fibonacci with EQL specializers for the base cases ((eql 0) and (eql 1)) and a default integer method that recurses. Compare clarity and performance to a single-function recursive version." }
        ],
        resources: ["Sonya Keene, OOP in CL, ch. 5-7"]
      },
      {
        id: "2.3", title: "Method Combinations",
        tags: ["clos", "macros"],
        time: "4h",
        goal: "Master :before/:after/:around orchestration and know when to define a custom combination.",
        concepts: [
          { name: "Standard method combination", explanation: "The default. Runs all :before methods (most-specific first), then the most-specific primary method (which may CALL-NEXT-METHOD), then all :after methods (most-specific last). Returns the primary's value." },
          { name: ":around methods", explanation: "Wrap the entire dispatch chain. Run before everything else; can call CALL-NEXT-METHOD to descend, or skip. Used for logging, transactions, dynamic-binding setup." },
          { name: "Built-in alternative combinations", explanation: "PROGN (call all in order, return last), + (sum results), LIST (collect into list), APPEND (concat), MAX/MIN, AND/OR (with short-circuit). Declared per-generic with :method-combination." },
          { name: "DEFINE-METHOD-COMBINATION", explanation: "Two forms: short (extending an operator like + or PROGN with custom qualifiers) and long (full custom logic over the method list). Powerful but rarely needed." },
          { name: "Auxiliary methods", explanation: ":before, :after, :around are method qualifiers — they tell the combination how to use the method. Custom combinations can define their own qualifier vocabulary." }
        ],
        exercises: [
          { difficulty: "easy", title: ":before and :after",
            description: "On a generic SAVE that takes a document, write a primary method that writes to disk, a :before method that validates, and an :after method that logs. Call it; observe the order." },
          { difficulty: "standard", title: "Audit trail with :around",
            description: "Define an :around method on a generic PROCESS-EVENT that records the call's class, args, return value, and elapsed time to a global log, then returns the primary value unchanged." },
          { difficulty: "stretch", title: "Custom combination",
            description: "Define a method combination AUDIT that calls all primary methods (returning the most-specific one's value), and additionally collects each method's return value with its specializer class into an audit log." }
        ],
        resources: ["Keene ch. 8", "HyperSpec 7.6.6"]
      },
      {
        id: "2.4", title: "MOP (Preview)",
        tags: ["clos", "meta"],
        time: "3h",
        goal: "Know that CLOS is built on CLOS, and you can extend it. Deep dive comes in Phase 11.",
        concepts: [
          { name: "Metaclasses", explanation: "Every class is an instance of a metaclass. The default is STANDARD-CLASS. You can write your own (subclass of STANDARD-CLASS) and use (:metaclass my-meta) in DEFCLASS." },
          { name: "Protocol functions", explanation: "VALIDATE-SUPERCLASS, COMPUTE-CLASS-PRECEDENCE-LIST, COMPUTE-SLOTS, SLOT-VALUE-USING-CLASS, ALLOCATE-INSTANCE. Each is a generic you can specialize on your metaclass." },
          { name: "closer-mop", explanation: "Portability layer for the MOP across SBCL, CCL, ECL, ABCL. Use it instead of implementation-specific symbols." },
          { name: "Intercession vs introspection", explanation: "Introspection: query the object system (CLASS-OF, CLASS-SLOTS). Intercession: change how the object system behaves (custom metaclass methods). The MOP supports both." }
        ],
        exercises: [
          { difficulty: "easy", title: "Introspect a class",
            description: "Use closer-mop to list the slot names, types, and accessors of one of your earlier classes." },
          { difficulty: "standard", title: "Tracking metaclass",
            description: "Define a metaclass TRACKED-CLASS that, in INITIALIZE-INSTANCE :after on instances of any class using it, registers the instance in a weak hash table. Use it via (:metaclass tracked-class)." },
          { difficulty: "stretch", title: "Slot-access logger",
            description: "Specialize SLOT-VALUE-USING-CLASS on a custom metaclass to log every slot read with the slot name and timestamp. Verify it doesn't break ordinary CLOS code." }
        ],
        resources: ["Kiczales et al, AMOP, ch. 1 and 5", "closer-mop on GitHub"]
      }
    ]
  },
  {
    id: 3, title: "Conditions and Restarts",
    subtitle: "The error-handling protocol nobody else has",
    time: "1 week",
    blurb: "Short phase, large impact. This is one of the genuinely unique features of CL — and the moment most people decide CL has earned its reputation.",
    modules: [
      {
        id: "3.1", title: "The Condition System",
        tags: ["core"],
        time: "3-4h",
        goal: "Stop modeling errors as Result types and start using the protocol designed for long-running symbolic programs.",
        concepts: [
          { name: "Conditions are objects, not return values", explanation: "A condition is a CLOS instance carrying contextual data. SIGNAL/ERROR raise it; the dynamic environment finds a handler. Control transfer is decoupled from the data." },
          { name: "Class hierarchy", explanation: "CONDITION → SERIOUS-CONDITION → ERROR. Also WARNING, SIMPLE-CONDITION. You subclass these via DEFINE-CONDITION (similar to DEFCLASS but for conditions)." },
          { name: "SIGNAL vs ERROR vs WARN vs CERROR", explanation: "SIGNAL: raise; if no handler, return nil. ERROR: raise; if no handler, enter debugger. WARN: like SIGNAL but for warnings. CERROR: ERROR with a built-in CONTINUE restart." },
          { name: "HANDLER-CASE", explanation: "(handler-case body (foo-error (c) ...) (bar-error () ...)). Like try/catch in other languages — unwinds the stack to the handler. Use when you want to abandon the failed operation." },
          { name: "HANDLER-BIND", explanation: "(handler-bind ((foo-error (lambda (c) ...))) body). The handler runs while the stack is still intact — it can decline to handle (just return), invoke a restart, or transfer control. The fundamental construct." }
        ],
        exercises: [
          { difficulty: "easy", title: "Define and signal",
            description: "(define-condition parse-error (error) ((line :initarg :line :reader pe-line))). Signal it from a small parsing function. Catch with HANDLER-CASE and print the line number." },
          { difficulty: "standard", title: "Bind vs case",
            description: "Compare HANDLER-BIND and HANDLER-CASE on the same condition. With HANDLER-BIND, the handler runs without unwinding — verify by raising another condition from inside the handler. With HANDLER-CASE, the body is gone by the time the handler runs." },
          { difficulty: "stretch", title: "Hierarchical handlers",
            description: "Define PARSE-ERROR with subclasses UNEXPECTED-TOKEN and UNTERMINATED-STRING. Write nested HANDLER-BIND blocks where the inner handles UNEXPECTED-TOKEN and the outer handles general PARSE-ERROR. Trigger each and verify the routing." }
        ],
        resources: ["Practical Common Lisp ch. 19 (read it twice)"]
      },
      {
        id: "3.2", title: "Restarts",
        tags: ["core"],
        time: "4h",
        goal: "The part nobody else has: signaling code offers recovery options; handlers higher up the stack pick one without unwinding.",
        concepts: [
          { name: "RESTART-CASE", explanation: "(restart-case body (skip () nil) (use-value (v) v)). Inside body, if a condition is signaled, available restarts include SKIP and USE-VALUE. Handlers can invoke them by name." },
          { name: "RESTART-BIND", explanation: "Lower-level than RESTART-CASE — like HANDLER-BIND vs HANDLER-CASE. The restart runs without unwinding. Used for restarts that don't transfer control." },
          { name: "INVOKE-RESTART", explanation: "From a handler, (invoke-restart 'use-value 42) transfers control to the named restart, passing arguments. The signaling form effectively returns the restart's value." },
          { name: "FIND-RESTART and COMPUTE-RESTARTS", explanation: "Query what restarts are available in the current dynamic context. Used for interactive UIs and for code that wants to be polite about which restarts it invokes." },
          { name: "Standard restarts", explanation: "ABORT, CONTINUE, MUFFLE-WARNING, STORE-VALUE, USE-VALUE. Some are bound by the system; you can shadow them. Most macros that signal errors offer at least CONTINUE or ABORT." }
        ],
        exercises: [
          { difficulty: "easy", title: "Two restarts",
            description: "Define a function that signals an error with two restarts: USE-DEFAULT (returns 0) and ABORT (re-signals). Call it from HANDLER-BIND that picks USE-DEFAULT. Verify the function returns 0." },
          { difficulty: "standard", title: "CSV parser restarts",
            description: "Build a CSV row parser. On a malformed row, signal a condition offering: SKIP-ROW (return nil), USE-DEFAULT-VALUES (return a row of nils), ABORT-PARSE (terminate). Drive it from two different handlers — one batch, one interactive (LET the user choose via FORMAT/READ)." },
          { difficulty: "stretch", title: "Restart cascade",
            description: "Build a layered system: low-level network call signals NETWORK-ERROR with RETRY restart; mid-level RPC layer wraps it, signals RPC-ERROR with FALLBACK-CACHE restart; high-level application catches both. Each layer adds restarts; the top-level handler chooses among all of them via COMPUTE-RESTARTS." }
        ],
        resources: ["PCL ch. 19 second half", "Kent Pitman, 'Condition Handling in the Lisp Language Family' (nhplace.com)"]
      }
    ]
  },
  {
    id: 4, title: "Macros",
    subtitle: "The hard one — and the discipline of restraint",
    time: "4-5 weeks",
    blurb: "The goal is not to write more macros. It's to know exactly when not to. The senior signal is preferring a function whenever a function suffices.",
    modules: [
      {
        id: "4.1", title: "Quasiquotation and Hygiene",
        tags: ["core", "macros"],
        time: "5-6h",
        goal: "Write correct macros that don't capture variables and don't double-evaluate arguments.",
        concepts: [
          { name: "Quasiquote `", explanation: "` (backquote) builds a template. Inside, , (comma) splices a value, ,@ splices a list inline. (let ((xs '(1 2))) `(a ,xs ,@xs b)) → (a (1 2) 1 2 b)." },
          { name: "GENSYM", explanation: "(gensym \"X-\") creates a fresh symbol with a unique name (X-1, X-2, …). No symbol with that name exists elsewhere — used inside macros to introduce bindings that can't shadow user code." },
          { name: "Variable capture (the bug)", explanation: "(defmacro swap (a b) `(let ((tmp ,a)) (setq ,a ,b) (setq ,b tmp))). If user has a variable named TMP, the macro's binding shadows it inside its expansion. Use GENSYM for the temporary." },
          { name: "WITH-GENSYMS", explanation: "(defmacro with-gensyms (vars &body body) `(let ,(mapcar (lambda (v) `(,v (gensym))) vars) ,@body)). The standard idiom for generating multiple gensyms inside a macro definition." },
          { name: "Double evaluation (the other bug)", explanation: "(defmacro square (x) `(* ,x ,x)) — if x is (incf counter), counter increments twice. Fix: bind x to a gensym first, then reference the gensym in the multiplication." },
          { name: "ONCE-ONLY", explanation: "(once-only (x) `(* ,x ,x)) generates code that evaluates x exactly once into a gensym, then references the gensym. Standard utility (alexandria provides it)." }
        ],
        exercises: [
          { difficulty: "easy", title: "Custom WHEN",
            description: "Write (defmacro my-when (test &body body) ...) using backquote and ,@. Test it. Then macroexpand-1 a sample call to see what code is generated." },
          { difficulty: "standard", title: "Short-circuit AND/OR",
            description: "Write MY-AND and MY-OR with correct short-circuit semantics. (my-and a b c) should evaluate a, then if true b, then if true c, returning the last truthy or NIL. Verify by passing forms with side effects." },
          { difficulty: "stretch", title: "ONCE-ONLY from scratch",
            description: "Implement (defmacro once-only (vars &body body) ...) yourself, without consulting Alexandria. Use it to fix a double-evaluation bug in a SQUARE macro and a CUBE macro that takes one expression and uses it three times." }
        ],
        resources: ["Paul Graham, On Lisp ch. 7-9 (free PDF)", "Practical Common Lisp ch. 8"]
      },
      {
        id: "4.2", title: "Idiomatic Macro Patterns",
        tags: ["macros"],
        time: "5-6h",
        goal: "Recognize the well-known macro shapes so you don't reinvent them.",
        concepts: [
          { name: "WITH- macros", explanation: "(with-open-file (s path) ...) — acquire a resource, bind it, ensure cleanup via UNWIND-PROTECT. The standard CL pattern for RAII-equivalent. Macro expansion: (let ((s (open path))) (unwind-protect (progn body) (close s)))." },
          { name: "DO- macros", explanation: "(dolist (x list) ...) — iterate, providing a bound variable. Often paired with optional return-value forms. Pattern: macro takes (var collection &optional result) and body." },
          { name: "Anaphoric macros", explanation: "(awhen (find-it) (use it)) — silently introduces the binding IT inside the body. Controversial (breaks hygiene by design). Useful for one-shot conditionals; avoid in larger scopes." },
          { name: "DEF- macros", explanation: "Macros that expand to multiple top-level forms (DEFUN + setf method + DEFMETHOD + ...) to package related definitions. Pattern: a single user-facing form generates a coherent bundle." },
          { name: "Code-generating DSLs", explanation: "Macros that interpret a sublanguage and emit ordinary CL. Example: ITERATE's iteration drivers, FORMAT's directives, LOOP's mini-language. The line where macros become small compilers." }
        ],
        exercises: [
          { difficulty: "easy", title: "WITH-TEMP-FILE",
            description: "Write (with-temp-file (var &key (extension \"tmp\")) &body body) that creates a temp file, binds its pathname to var, ensures deletion in an UNWIND-PROTECT cleanup form. Test that the file is gone even if body throws." },
          { difficulty: "standard", title: "Anaphoric trio",
            description: "Implement AWHEN, AIF, AAND. Each binds IT to the test value inside the body. Verify with nested usage: (awhen (gethash :user table) (awhen (user-email it) ...))." },
          { difficulty: "stretch", title: "DEFREL macro",
            description: "Write (defrel name (&rest slots) &key) that expands to: a DEFCLASS, a constructor MAKE-NAME, a printer DEFMETHOD PRINT-OBJECT, and a JSON-serializer DEFMETHOD TO-JSON. One DEFREL form, four definitions emitted." }
        ],
        resources: ["On Lisp ch. 11, 14, 15, 16", "anaphora library on Quicklisp"]
      },
      {
        id: "4.3", title: "Compiler Macros",
        tags: ["macros", "performance"],
        time: "3h",
        goal: "Know the often-overlooked sibling of regular macros — these run after macroexpansion to optimize calls.",
        concepts: [
          { name: "DEFINE-COMPILER-MACRO", explanation: "(define-compiler-macro foo (&whole form ...) ...). Defined alongside a regular function FOO. When the compiler sees a call to FOO, it consults the compiler macro first; if it returns the original form, no rewrite happens." },
          { name: "&WHOLE", explanation: "Captures the entire original form, so the macro can choose to decline by returning &WHOLE unchanged. This is the standard way to opt out conditionally." },
          { name: "Constant-folding via compiler macros", explanation: "If an argument is constant at compile time (CONSTANTP), the macro can compute the result and emit a literal. Powerful for pre-computing format strings, lookup tables, regex compilation." },
          { name: "Distinction from inlining", explanation: "(declaim (inline foo)) tells the compiler to copy FOO's body at every call site. Compiler macros transform the call form. Both can compose." }
        ],
        exercises: [
          { difficulty: "easy", title: "REPEAT-STRING constant fold",
            description: "Write a function REPEAT-STRING (s n) that returns s concatenated n times. Then write a compiler macro that, when n is a constant integer ≤ 10, emits a literal CONCATENATE call with the strings unrolled." },
          { difficulty: "standard", title: "Format string precompile",
            description: "Write (deffmt name format-string) that defines a function NAME taking the FORMAT arguments. Add a compiler macro that, when arguments are passed as literals, expands directly to the formatted result string." },
          { difficulty: "stretch", title: "Selective specialization",
            description: "Write a generic ADD-VEC for two vectors. Write a compiler macro that, when both arguments are declared (simple-array double-float (3)), emits an unrolled three-way add. Verify with DISASSEMBLE that the unrolled version produces tighter code." }
        ],
        resources: ["HyperSpec 3.2.2.1", "Cookbook → Optimization"]
      },
      {
        id: "4.4", title: "Reader Macros (Deeper)",
        tags: ["macros"],
        time: "3h",
        goal: "Add new surface syntax when, and only when, justified.",
        concepts: [
          { name: "Non-dispatching macro characters", explanation: "SET-MACRO-CHARACTER #\\$ #'my-handler — the reader, on seeing $, calls your handler with the stream. Handler reads more and returns a Lisp object." },
          { name: "Recursive READ", explanation: "Inside a reader macro, call (read stream t nil t) to consume more — the final T means 'recursive call', so reader-state like #= references work properly." },
          { name: "Dispatching macro characters", explanation: "Already used #h above. SET-DISPATCH-MACRO-CHARACTER lets you add new # subcommands without conflicting with existing ones." },
          { name: "named-readtables", explanation: "A library that lets you define readtables as first-class objects with names, importable via (in-readtable my-rt). Solves the global-pollution problem of raw reader macros." },
          { name: "When not to use reader macros", explanation: "Reader macros affect everyone parsing your file. Avoid in libraries — your users may not want your syntax. Restrict to applications, or scope tightly via named-readtables." }
        ],
        exercises: [
          { difficulty: "easy", title: "Dollar-quote",
            description: "Make $foo expand to the symbol FOO (i.e., a variant quote). Install with SET-MACRO-CHARACTER. Test that $(a b c) reads as the list (a b c)." },
          { difficulty: "standard", title: "JSON literal",
            description: "Write a reader macro #j{ ... } that reads JSON-like literals into hash tables. Use recursive READ to parse nested structures. Be careful about trailing commas and string escaping." },
          { difficulty: "stretch", title: "Scope it",
            description: "Wrap your #j macro in a named-readtable. Write two files: one imports the readtable, one doesn't. Verify the second file parses normally even though the first uses #j{} extensively." }
        ],
        resources: ["named-readtables README", "Cookbook → Reader macros"]
      },
      {
        id: "4.5", title: "When NOT to Use Macros",
        tags: ["macros"],
        time: "2h",
        goal: "The lesson that separates intermediate from senior macro use.",
        concepts: [
          { name: "The rule of thumb", explanation: "If a function would do, use a function. Macros are for things you can't do otherwise: controlling evaluation, introducing binding constructs, generating code at compile time. Anything else and you're paying complexity for no gain." },
          { name: "Tell-tale anti-patterns", explanation: "A macro that just calls a function with quoted arguments. A macro that doesn't take a body or doesn't suppress evaluation. A macro whose users have to remember which arguments are evaluated." },
          { name: "Functions are composable; macros are not", explanation: "(mapcar #'foo list) — works. (mapcar #'when list) — doesn't, WHEN is a macro. Higher-order programming requires functions. Most of your codebase should be functions." },
          { name: "When macros earn their place", explanation: "WITH- patterns (resource cleanup), iteration constructs that need to introduce variables, DSLs that compile to CL, performance-critical compile-time computation. That's most of the legitimate list." }
        ],
        exercises: [
          { difficulty: "easy", title: "Audit one of your macros",
            description: "Pick a macro you wrote in 4.1-4.4. Try to rewrite it as a function (possibly higher-order, taking a thunk). Document exactly which capability you lose." },
          { difficulty: "standard", title: "MAP-OVER-WHEN",
            description: "You can't (mapcar #'when list1 list2). Write MAP-OVER-WHEN as a function or macro that achieves the equivalent: for each pair, if the first is truthy, return the second, else NIL. Justify your choice." },
          { difficulty: "stretch", title: "Refactor a known macro",
            description: "Take ALEXANDRIA:IF-LET. Read its expansion. Argue whether it could be a function (it can't — explain precisely why)." }
        ],
        resources: ["On Lisp ch. on macro hygiene and the macro/function distinction"]
      }
    ]
  },
  {
    id: 5, title: "Performance and the Type System",
    subtitle: "Cooperate with the compiler",
    time: "2-3 weeks",
    blurb: "CL can be in the same league as Rust on numeric hot paths. Getting there means giving the compiler enough type information to eliminate boxing.",
    modules: [
      {
        id: "5.1", title: "Type Specifiers in Depth",
        tags: ["types", "performance"],
        time: "3-4h",
        goal: "Write precise type specs that the compiler can use to specialize code.",
        concepts: [
          { name: "Parameterized DEFTYPE", explanation: "(deftype matrix (rows cols) `(simple-array double-float (,rows ,cols))). At declaration site, you write (matrix 4 4); the compiler resolves to the full array spec and can specialize accesses." },
          { name: "SATISFIES (use sparingly)", explanation: "(satisfies primep) is opaque to the compiler — it can't reason about subtypes or specialize code. Useful for runtime checks, not for performance." },
          { name: "Subtype hierarchy under NUMBER", explanation: "NUMBER → REAL → RATIONAL/FLOAT → INTEGER/RATIO + SHORT-FLOAT/SINGLE-FLOAT/DOUBLE-FLOAT/LONG-FLOAT. Also FIXNUM (integers fitting in a machine word). Knowing this hierarchy is essential for declarations." },
          { name: "SUBTYPEP returns two values", explanation: "(subtypep 'fixnum 'integer) → T, T (yes, certainly). (subtypep '(satisfies primep) 'integer) → NIL, NIL (don't know). The second value is the certainty flag — never ignore it." },
          { name: "Specialized array types", explanation: "(simple-array single-float (*)) is a one-dimensional float array with no fill pointer or adjustability — the most efficient. Generic ARRAY allows boxing; SIMPLE-ARRAY of a specific element type does not." }
        ],
        exercises: [
          { difficulty: "easy", title: "Fixnum check",
            description: "Use SUBTYPEP to check: is FIXNUM a subtype of INTEGER? Of NUMBER? Is INTEGER a subtype of FIXNUM? Predict each before evaluating." },
          { difficulty: "standard", title: "Matrix type alias",
            description: "Define (deftype matrix (rows cols)) for a fixed-shape DOUBLE-FLOAT 2D simple-array. Write a function MATRIX-MULT declared to take two MATRIX 4 4 and return a MATRIX 4 4. Verify SBCL accepts and uses the declaration." },
          { difficulty: "stretch", title: "Constraint type",
            description: "Use SATISFIES to define POSITIVE-FLOAT as (and float (satisfies plusp)). Verify with TYPEP. Then explain why declaring a function arg as POSITIVE-FLOAT helps less than declaring it (FLOAT 0.0)." }
        ],
        resources: ["HyperSpec ch. 4", "SBCL manual on type declarations"]
      },
      {
        id: "5.2", title: "Declarations and Optimization",
        tags: ["performance"],
        time: "5h",
        goal: "Make the compiler eliminate boxing, type checks, and dispatch overhead in your hot loops.",
        concepts: [
          { name: "DECLARE", explanation: "Inside a function body's first position: (declare (type fixnum n) (optimize (speed 3) (safety 1))). Tells the compiler about argument and local types and what to prioritize." },
          { name: "THE", explanation: "(the fixnum (+ x y)) — promises that the expression returns a fixnum. The compiler can use this to choose specialized arithmetic. With low SAFETY, no runtime check; with high SAFETY, checks at runtime." },
          { name: "DECLAIM and PROCLAIM", explanation: "(declaim (inline foo)) globally requests inlining. DECLAIM is for top-level (compile-time effect). PROCLAIM is the runtime-effective version. Use DECLAIM in source files." },
          { name: "Optimization qualities", explanation: "SPEED, SAFETY, SPACE, DEBUG, COMPILATION-SPEED — each on 0-3. (optimize (speed 3) (safety 0) (debug 0)) is the production-perf setting. (safety 3 debug 3) is interactive-development." },
          { name: "Declarations are advisory", explanation: "The compiler is allowed to ignore them. In practice, SBCL aggressively respects declarations and emits notes when it can't. Read the notes." }
        ],
        exercises: [
          { difficulty: "easy", title: "Naive vs declared",
            description: "Write a function SUM-VECTOR taking a list of integers. Time on a 10000-element list. Now declare the argument as LIST and add (the fixnum) to the accumulator. Re-time. Note any change." },
          { difficulty: "standard", title: "Matrix multiply, two versions",
            description: "Write a naive matrix multiply for (simple-array double-float (* *)). Then write a declared version with full type specs and (optimize (speed 3) (safety 1)). Compare with TIME on 200×200 matrices. Expect at least 10× difference." },
          { difficulty: "stretch", title: "Eliminate every note",
            description: "Run your declared matrix multiply with C-c C-c (compile). Read every SBCL note. For each one, modify the code (declarations, THE forms, structural changes) until SBCL emits no notes. Document what each change accomplished." }
        ],
        resources: ["SBCL manual on optimization", "Cookbook → Optimization"]
      },
      {
        id: "5.3", title: "SBCL-Specific Tools",
        tags: ["performance"],
        time: "4h",
        goal: "Use SBCL's profiler and disassembler effectively. Stop guessing about performance.",
        concepts: [
          { name: "sb-sprof", explanation: "Statistical sampling profiler. (sb-sprof:with-profiling (:report :graph) ...) — runs and dumps a call graph with %time per function. Modes: :alloc tracks consing. Essential first step." },
          { name: "DISASSEMBLE", explanation: "(disassemble #'foo) prints x86-64 (or whatever) machine code. Look for explicit type tag tests, boxed-float move instructions, allocator calls — these are the things to eliminate." },
          { name: "sb-introspect", explanation: "Programmatic access to SBCL internals: function lambda lists, source locations, who-calls relationships. Useful for tooling and for understanding what your code actually compiles to." },
          { name: "TIME", explanation: "(time form) prints elapsed time, GC time, bytes consed. Bytes consed > 0 in a hot loop is a flag — likely an unboxed-to-boxed transition." },
          { name: "GC settings", explanation: "(sb-ext:gc :full t) for a full GC. (setf (sb-ext:bytes-consed-between-gcs) ...) tunes the nursery size. Rarely needed; default is good." }
        ],
        exercises: [
          { difficulty: "easy", title: "Time and space",
            description: "Write a deliberately allocating function (e.g., (loop repeat 10000 collect (cons 1 2))). Run with TIME. Note bytes consed. Then write a non-allocating equivalent with a pre-allocated vector. Compare." },
          { difficulty: "standard", title: "Profile your matrix multiply",
            description: "Wrap your matrix multiply from 5.2 in (sb-sprof:with-profiling (:report :graph) ...). Identify the hottest function. Inspect its disassembly with DISASSEMBLE." },
          { difficulty: "stretch", title: "Allocation hunt",
            description: "Profile your matrix multiply with (sb-sprof:with-profiling (:mode :alloc) ...). Find the line that allocates. Eliminate it (probably via DECLARE or by replacing AREF with ROW-MAJOR-AREF). Re-profile to confirm." }
        ],
        resources: ["SBCL manual chapter on sb-sprof", "Stas Boukarev's blog on SBCL performance"]
      },
      {
        id: "5.4", title: "Compiler Notes Decoded",
        tags: ["performance"],
        time: "3h",
        goal: "Turn SBCL's compiler chatter from noise into actionable information.",
        concepts: [
          { name: "'unable to optimize because' notes", explanation: "SBCL telling you what it would have done if it had more type info. Add a declaration for the missing type." },
          { name: "'doing FLOAT to POINTER coercion' notes", explanation: "A float was boxed (heap-allocated). Usually because the result type couldn't be inferred. Add (the double-float ...) around the expression." },
          { name: "'forced to do GENERIC-+ ' notes", explanation: "Arithmetic dispatched at runtime instead of using a specialized operator. Declare the operands' types." },
          { name: "Reading transforms", explanation: "SBCL's compiler has hundreds of source transforms. The notes hint at which ones almost matched. Reading src/compiler/srctran.lisp in SBCL teaches you what shapes the compiler likes." }
        ],
        exercises: [
          { difficulty: "easy", title: "Trigger a note",
            description: "Write a function (defun add (a b) (+ a b)). Compile in a fresh REPL with (declaim (optimize (speed 3) (safety 1))). Read the notes. Add type declarations until the notes go away." },
          { difficulty: "standard", title: "Three notes, three fixes",
            description: "Take three different compiler notes from your matrix multiply session. For each, write a one-paragraph explanation: what it means, what code triggered it, and what the fix was." },
          { difficulty: "stretch", title: "Source-transform spelunk",
            description: "Pick one SBCL source transform from src/compiler/srctran.lisp (e.g., the AREF folding for constant indices). Write a small example that benefits from it. Verify with DISASSEMBLE that the transform fires." }
        ],
        resources: ["SBCL manual", "src/compiler/ in SBCL repo"]
      }
    ]
  },
  {
    id: 6, title: "Systems, Tooling, Distribution",
    subtitle: "Ship code, not just experiments",
    time: "1-2 weeks",
    blurb: "Mostly pull-on-demand — work through these when you actually need to package or ship something.",
    modules: [
      {
        id: "6.1", title: "ASDF in Depth",
        tags: ["core"],
        time: "3-4h",
        goal: "Structure projects so they build, test, and load reliably.",
        concepts: [
          { name: "DEFSYSTEM basics", explanation: "(defsystem :my-app :depends-on (:alexandria :str) :components ((:file \"package\") (:file \"main\" :depends-on (\"package\")))). The .asd file declares dependencies and compilation order." },
          { name: ":serial vs explicit deps", explanation: ":serial t means each component depends on the previous in order — concise but conflates compilation order with logical structure. Explicit :depends-on per file is more honest." },
          { name: "Modules", explanation: "(:module \"src\" :components (...)) groups files in a subdirectory. Lets you mirror your filesystem in the system definition without ugly path strings." },
          { name: "package-inferred-system", explanation: "(:class :package-inferred-system) — every file is its own sub-system, with dependencies inferred from its DEFPACKAGE :use clause. Java-style fine-grained loading. Use for large codebases." },
          { name: "Test systems", explanation: "Define a separate :my-app/tests system. Wire it into the main system via (:in-order-to ((test-op (test-op :my-app/tests))))." }
        ],
        exercises: [
          { difficulty: "easy", title: "Convert one file to a system",
            description: "Take any earlier exercise file. Write a .asd file declaring it as a single-file system with one dependency (alexandria). Load via (asdf:load-system :your-system)." },
          { difficulty: "standard", title: "Three-file project",
            description: "Restructure into src/package.lisp, src/utils.lisp, src/main.lisp with explicit :depends-on between files. Add a tests/ folder with its own sub-system. Verify (asdf:test-system :your-system) runs the tests." },
          { difficulty: "stretch", title: "package-inferred-system",
            description: "Convert your three-file project to use :class :package-inferred-system. Each file's DEFPACKAGE drives its dependencies. Verify changing one file's :use list correctly causes ASDF to recompile dependents." }
        ],
        resources: ["ASDF manual at common-lisp.net", "Cookbook → Systems"]
      },
      {
        id: "6.2", title: "Quicklisp / ocicl / vend",
        tags: ["core"],
        time: "2h",
        goal: "Pick a dependency strategy that matches your reproducibility needs.",
        concepts: [
          { name: "Quicklisp", explanation: "Monthly dist of mutually-tested CL libraries. Install via the canonical script. (ql:quickload :foo) downloads and loads. Default for most CL workflows since 2010." },
          { name: "Ultralisp", explanation: "An additional dist providing rolling releases of libraries (often newer versions than Quicklisp). Add to *quicklisp-dist-enabled-p*." },
          { name: "ocicl", explanation: "Modern alternative. Distributes packages as OCI artifacts (container registry layer) with sigstore verification. Handles per-project isolation in one tool — no separate qlot needed." },
          { name: "qlot", explanation: "Wraps Quicklisp with project-local lockfiles (qlfile, qlfile.lock). Preferred for reproducible builds when staying on the Quicklisp side." },
          { name: "vend", explanation: "Vendors dependencies directly into your project tree. (vend get) clones source code into vendored/. Ultimate reproducibility, at cost of repo size." }
        ],
        exercises: [
          { difficulty: "easy", title: "Install Quicklisp",
            description: "Follow quicklisp.org instructions. (ql:quickload :alexandria). Verify (alexandria:flatten '(1 (2 3) ((4)))) → (1 2 3 4)." },
          { difficulty: "standard", title: "Project-local with qlot",
            description: "(ql:quickload :qlot). In a project, write a qlfile naming your deps. (qlot install) creates .qlot/. (qlot exec sbcl) runs SBCL with isolated deps. Verify deletion of ~/quicklisp doesn't break this project." },
          { difficulty: "stretch", title: "Switch to ocicl, generate SBOM",
            description: "Install ocicl via Homebrew. Set up a project with ocicl-managed deps (ocicl install :alexandria). Generate a CycloneDX SBOM with (ocicl create-sbom). Inspect the result." }
        ],
        resources: ["quicklisp.org", "github.com/ocicl/ocicl", "github.com/fukamachi/qlot"]
      },
      {
        id: "6.3", title: "Testing",
        tags: ["core"],
        time: "3-4h",
        goal: "Pick a test framework and integrate it into your ASDF system.",
        concepts: [
          { name: "FiveAM", explanation: "Most established. (def-suite my-app) (in-suite my-app) (test add (is (= 4 (+ 2 2)))). Mature, used everywhere." },
          { name: "Parachute", explanation: "Modern, with dependencies, fixtures, restarts, and parallel execution. (define-test add () (is = 4 (+ 2 2))). Recommended for greenfield." },
          { name: "Rove", explanation: "Successor to Prove. Pytest-like ergonomics. Active development." },
          { name: "Property-based testing", explanation: "check-it library — QuickCheck-style randomized testing. (gen-list (gen-integer)) generates lists of integers; you assert properties that should hold for all inputs." },
          { name: "Mocking", explanation: "Mockingbird — stub functions with controlled return values, verify they were called with expected args. Useful for isolating units that interact with IO." }
        ],
        exercises: [
          { difficulty: "easy", title: "First Parachute suite",
            description: "Add Parachute to your project. Write a test file with three assertions on functions from earlier exercises. Run via (parachute:test :your-tests)." },
          { difficulty: "standard", title: "Wire to ASDF",
            description: "In your main .asd, add :in-order-to ((test-op (test-op :your-tests))) and a :perform method that invokes Parachute. Run via (asdf:test-system :your-system)." },
          { difficulty: "stretch", title: "Property tests",
            description: "Use check-it to test a property: REVERSE applied twice is identity. Generate random lists. When found a counterexample (you won't, but pretend), use Parachute to formalize the regression." }
        ],
        resources: ["FiveAM, Parachute, Rove on common-lisp.net"]
      },
      {
        id: "6.4", title: "Building Binaries",
        tags: ["core"],
        time: "3h",
        goal: "Ship a CLI tool. Verify it runs on a clean machine without SBCL installed.",
        concepts: [
          { name: "save-lisp-and-die", explanation: "(sb-ext:save-lisp-and-die \"my-bin\" :toplevel #'main :executable t). Dumps the entire SBCL image plus your code into a single binary. Startup is instant." },
          { name: ":executable t", explanation: "Without it, you get a core image that needs SBCL to launch. With it, you get a self-contained executable. Linux/macOS: an ELF/Mach-O wrapper around the core." },
          { name: "Compression", explanation: ":compression t (or 9 for max) shrinks the binary ~50% but increases startup by tens of milliseconds. Worth it for distribution; skip for fastest startup." },
          { name: "Suppressing the banner", explanation: "Default SBCL prints version info on launch. Suppress via the :toplevel function (don't print) and the :save-runtime-options option." },
          { name: "Cross-compilation caveats", explanation: "SBCL doesn't cross-compile easily. To ship Linux binaries from macOS, build inside a Docker container with the target SBCL installed." }
        ],
        exercises: [
          { difficulty: "easy", title: "Hello binary",
            description: "Write a one-file program that prints hello. (asdf:make :your-system) won't suffice — write a build script that calls (sb-ext:save-lisp-and-die ...). Run the binary." },
          { difficulty: "standard", title: "CLI with clingon",
            description: "(ql:quickload :clingon). Build a CLI taking subcommands and flags. Compile to a binary. Verify --help works and that flags parse." },
          { difficulty: "stretch", title: "Distributable binary",
            description: "Add :compression t. Strip the binary. Use file (1) and ldd (1) to inspect. Copy to a clean VM (Docker container) without SBCL installed and run it. Document the size and startup time." }
        ],
        resources: ["SBCL manual on saving cores", "github.com/dnaeon/clingon"]
      }
    ]
  },
  {
    id: 7, title: "Concurrency and Foreign Code",
    subtitle: "Threads, parallelism, and the FFI",
    time: "1-2 weeks",
    blurb: "Threading and FFI in CL are pleasantly low-friction once you know the libraries.",
    modules: [
      {
        id: "7.1", title: "Threads",
        tags: ["core", "performance"],
        time: "3h",
        goal: "Write portable threaded CL using bordeaux-threads.",
        concepts: [
          { name: "bordeaux-threads", explanation: "Portable threading API across SBCL, CCL, ECL, ABCL, LispWorks. (bt:make-thread (lambda () ...) :name \"worker\"). (bt:join-thread t) waits for completion." },
          { name: "Locks", explanation: "(bt:make-lock), (bt:with-lock-held (lock) body). Standard mutex; recursive variant via :recursive t. Always prefer WITH-LOCK-HELD over manual ACQUIRE/RELEASE." },
          { name: "Condition variables", explanation: "(bt:make-condition-variable), (bt:condition-wait cv lock), (bt:condition-notify cv). Wait/notify pattern. Lock must be held when calling wait." },
          { name: ":special declarations across threads", explanation: "Special variables (DEFVAR/DEFPARAMETER) are dynamically scoped — each thread gets its own binding when entering a binding form. Without explicit binding, all threads see the global value." },
          { name: "SBCL native threads", explanation: "SBCL's threads are 1:1 with OS threads on Linux. True parallelism on multi-core. No GIL." }
        ],
        exercises: [
          { difficulty: "easy", title: "Two threads, one counter",
            description: "Spawn two threads each incrementing a shared counter 100000 times. First with no lock (observe race). Then with bt:with-lock-held. Verify the locked version always reaches 200000." },
          { difficulty: "standard", title: "Producer-consumer",
            description: "Implement a bounded queue with a lock and two condition variables (not-full, not-empty). Spawn one producer and two consumers. Verify no items are lost or duplicated." },
          { difficulty: "stretch", title: "Parallel matrix multiply",
            description: "Take your matrix multiply from Phase 5. Spawn one thread per row of the result. Time on a 4-core machine. Compare to single-threaded." }
        ],
        resources: ["bordeaux-threads docs", "SBCL manual on threading"]
      },
      {
        id: "7.2", title: "Higher-Level Parallelism",
        tags: ["performance"],
        time: "2h",
        goal: "Use lparallel for parallel map/reduce without manual thread plumbing.",
        concepts: [
          { name: "lparallel kernel", explanation: "(setf lparallel:*kernel* (lparallel:make-kernel 4)). Creates a worker pool. All subsequent parallel ops use this kernel." },
          { name: "pmap, pmap-into, preduce", explanation: "Drop-in replacements for MAPCAR, MAP-INTO, REDUCE that distribute work across the kernel. (lparallel:pmap 'list #'expensive-fn list)." },
          { name: "Futures", explanation: "(lparallel:future (long-computation)). Returns immediately. (lparallel:force future) blocks for the result. Compose for pipelines." },
          { name: "Channels", explanation: "(make-channel), (submit-task channel #'fn args), (receive-result channel). Lower-level than futures — useful when you have many tasks and want to consume results in order." }
        ],
        exercises: [
          { difficulty: "easy", title: "Parallel map",
            description: "Replace MAPCAR with PMAP for a list of 100 web fetches (or simulated long ops with SLEEP). Time both. Note speedup." },
          { difficulty: "standard", title: "Pipeline with futures",
            description: "Build a 3-stage pipeline (fetch → parse → store) where each stage runs in parallel for different items. Use futures to chain them." },
          { difficulty: "stretch", title: "Parallel matrix multiply, again",
            description: "Rewrite your matrix multiply with PMAP-INTO instead of manual threads. Compare loc and timing to the bordeaux-threads version." }
        ],
        resources: ["lparallel docs"]
      },
      {
        id: "7.3", title: "Foreign Function Interface",
        tags: ["foreign", "performance"],
        time: "4h",
        goal: "Wrap a C library cleanly using CFFI.",
        concepts: [
          { name: "DEFCFUN", explanation: "(defcfun \"strlen\" :int (s :string)). Declares a C function callable from CL. The string :s is automatically marshalled." },
          { name: "DEFCSTRUCT and foreign objects", explanation: "(defcstruct point (x :double) (y :double)). (with-foreign-object (p '(:struct point)) ...). Allocate, access fields with FOREIGN-SLOT-VALUE." },
          { name: "Loading libraries", explanation: "(define-foreign-library libfoo (:unix \"libfoo.so\") (:darwin \"libfoo.dylib\") (:windows \"libfoo.dll\")). (use-foreign-library libfoo)." },
          { name: "Callbacks", explanation: "(defcallback my-cb :int ((x :int)) (* x 2)). The C side gets a function pointer it can invoke. The CL function runs on whatever thread C calls it from — be careful with GC." },
          { name: "Garbage collection and pinning", explanation: "GC may move objects in memory. Foreign code holding a pointer to CL-allocated memory will see corruption. Use SB-EXT:WITH-PINNED-OBJECTS or copy data into FOREIGN-ALLOC'd buffers." }
        ],
        exercises: [
          { difficulty: "easy", title: "Wrap strlen",
            description: "(ql:quickload :cffi). Wrap the C strlen function from libc. Call it on a Lisp string. Verify the result." },
          { difficulty: "standard", title: "libuuid",
            description: "Wrap three functions from libuuid: uuid_generate, uuid_unparse, uuid_clear. Handle the byte buffer (uuid_t is char[16]). Test by generating and printing UUIDs." },
          { difficulty: "stretch", title: "Callback into a C qsort",
            description: "Use CFFI to call C's qsort, passing a Lisp lambda as the comparator via DEFCALLBACK. Sort a buffer of ints. Verify the result matches Lisp's SORT." }
        ],
        resources: ["CFFI manual at common-lisp.net"]
      }
    ]
  },
  {
    id: 8, title: "Practical Application Stack",
    subtitle: "Web, data, glue",
    time: "2-3 weeks",
    blurb: "Pull-on-demand. Work through these when building a real app — not before.",
    modules: [
      {
        id: "8.1", title: "Web",
        tags: ["web"],
        time: "5h",
        goal: "Build and deploy a small CL web service.",
        concepts: [
          { name: "Clack", explanation: "The WSGI/Rack of CL. A standard interface — your app is a function (lambda (env) ...). Backends: Hunchentoot (threaded), Woo (libev async), Wookie (cl-async)." },
          { name: "Routing layers", explanation: "Ningle (microframework), Lucerne (Flask-like), Snooze (REST, treats HTTP errors as conditions). All sit on Clack. Pick by complexity." },
          { name: "Spinneret", explanation: "(with-html (:div :class \"card\" (:h1 title) (:p body))) — HTML as Lisp. Composable, first-class, no template language. Recommended over the older cl-who." },
          { name: "Lass", explanation: "CSS-as-Lisp. (lass:compile-and-write '(div :color red :font-size 14px)). Useful when you want to generate styles programmatically." },
          { name: "JSON via jzon", explanation: "(jzon:parse \"{\\\"a\\\":1}\") returns a hash table. (jzon:stringify hash). The most correct CL JSON library — handles surrogate pairs, large datasets, doesn't crash on malformed input." }
        ],
        exercises: [
          { difficulty: "easy", title: "Hello server",
            description: "Use Clack + Hunchentoot. Serve \"hello world\" on port 5000. Verify with curl." },
          { difficulty: "standard", title: "REST + JSON",
            description: "Build a Ningle app with two routes: GET /items returns a JSON array, POST /items accepts a JSON body and appends. Use jzon. Test with curl." },
          { difficulty: "stretch", title: "Server-rendered page",
            description: "Add a third route GET / that renders an HTML page with Spinneret listing the items. Style with Lass. Verify in a browser." }
        ],
        resources: ["lispcookbook → Web", "github.com/fukamachi/clack"]
      },
      {
        id: "8.2", title: "Persistence",
        tags: ["web"],
        time: "3-4h",
        goal: "Talk to PostgreSQL or SQLite from CL.",
        concepts: [
          { name: "cl-postgres + postmodern", explanation: "Direct binary protocol PostgreSQL client. Postmodern adds a query DSL: (query (:select '* :from 'users)). Type-safe at compile time." },
          { name: "mito", explanation: "ORM on top of postmodern/cl-dbi. (defclass user () ((name :col-type :text)) (:metaclass mito:dao-table-class)). Generates schema, queries, migrations." },
          { name: "cl-sqlite", explanation: "Wrapper around SQLite. (sqlite:connect path), (sqlite:execute-non-query db sql), (sqlite:execute-to-list db sql)." },
          { name: "bknr.datastore", explanation: "Object-prevalence persistence — your CLOS objects are persisted via journaled snapshots. No SQL. Used by some production CL apps." }
        ],
        exercises: [
          { difficulty: "easy", title: "SQLite CRUD",
            description: "Use cl-sqlite. Create a table, insert three rows, query all, update one, delete one. Verify with a SELECT after each step." },
          { difficulty: "standard", title: "mito User model",
            description: "Define a USER class with mito. Migrate the schema. Insert via MAKE-DAO. Query via FIND-DAO. Update via SAVE-DAO." },
          { difficulty: "stretch", title: "Postmodern raw + ORM mix",
            description: "Use postmodern's query DSL for a complex JOIN that mito doesn't support cleanly. Combine with mito for the ordinary CRUD operations on the same database." }
        ],
        resources: ["github.com/fukamachi/mito", "marijn.haverbeke.nl/postmodern"]
      },
      {
        id: "8.3", title: "Data Formats",
        tags: ["web"],
        time: "2h",
        goal: "Read and write the formats you'll actually encounter.",
        concepts: [
          { name: "JSON: jzon (preferred)", explanation: "Correctness-first. Handles edge cases (surrogate pairs, large numbers). Returns hash tables for objects. The current sane default." },
          { name: "JSON: shasht", explanation: "Alternative — encodes CLOS objects, structures, hash tables. Incremental encoding. Good when you want CL-object-to-JSON without manual mapping." },
          { name: "YAML", explanation: "cl-yaml wraps libyaml. (yaml:parse \"key: value\")." },
          { name: "CSV", explanation: "cl-csv for plain reading. vellum + vellum-csv for data-frame-style work (column-oriented, type-aware)." },
          { name: "XML", explanation: "CXML for general use. FXML fork for safer parsing of untrusted input." }
        ],
        exercises: [
          { difficulty: "easy", title: "Round-trip JSON",
            description: "Parse a JSON file with jzon. Modify the resulting hash table. Stringify back. Verify the result is equivalent JSON." },
          { difficulty: "standard", title: "JSON → YAML",
            description: "Read a JSON file. Walk the structure. Emit equivalent YAML using cl-yaml. Verify that round-tripping (yaml-to-json-to-yaml) yields the original." },
          { difficulty: "stretch", title: "Streaming CSV processing",
            description: "Use cl-csv's streaming parser to process a 1GB CSV without loading it into memory. Aggregate one column's sum on the fly. Compare memory usage to a non-streaming version." }
        ],
        resources: ["github.com/Zulu-Inuoe/jzon", "awesome-cl JSON section"]
      },
      {
        id: "8.4", title: "Practical Glue",
        tags: ["core"],
        time: "2h",
        goal: "Know the standard utility libraries — almost every project uses these.",
        concepts: [
          { name: "alexandria", explanation: "The de-facto extended standard library. WHEN-LET, IF-LET, COMPOSE, CURRY, CONJUNCTION, READ-FILE-INTO-STRING, HASH-TABLE-KEYS — dozens of obvious utilities." },
          { name: "serapeum", explanation: "More aggressive utilities, builds on alexandria. ~> threading macro, ESCASE/ECCASE-OF for exhaustive case dispatch, OP for terse partial application." },
          { name: "trivia", explanation: "Optimal pattern matching with destructuring, guards, OR-patterns, type patterns. (match x ((list a b) ...) ((cons a _) ...)). Coming from Rust this will feel natural." },
          { name: "str", explanation: "String utilities that don't make you suffer. (str:split \" \" line), (str:contains? \"foo\" s), (str:trim s), (str:downcase s)." },
          { name: "local-time", explanation: "Date/time done right. TIMESTAMP, ENCODE-TIMESTAMP, FORMAT-TIMESTRING, parse-timestring. Time zones, ISO formats, arithmetic." },
          { name: "uiop", explanation: "Ships with ASDF. Filesystem (uiop:directory-files, uiop:read-file-string), subprocess (uiop:run-program), portability shims." }
        ],
        exercises: [
          { difficulty: "easy", title: "Refactor with alexandria",
            description: "Take any earlier exercise. Replace verbose code with alexandria utilities (e.g., HASH-TABLE-ALIST, FLATTEN, ASSOC-VALUE)." },
          { difficulty: "standard", title: "Pattern match a parser",
            description: "Take your CSV parser from 3.2. Rewrite the row-handling logic with trivia:match instead of cond/typecase. Compare clarity." },
          { difficulty: "stretch", title: "ETL one-liner",
            description: "With serapeum's ~> threading and str/uiop utilities, write a one-pipeline expression that reads a CSV file, splits a column, lowercases, deduplicates, sorts, writes to a file. Compare to the imperative version." }
        ],
        resources: ["alexandria, serapeum, trivia, str, local-time, uiop on common-lisp.net"]
      }
    ]
  },
  {
    id: 9, title: "Symbolic AI in Common Lisp",
    subtitle: "Where the interests pay back",
    time: "4-6 weeks",
    blurb: "CL was the language of classical AI for good reasons that haven't gone away — they've just been overshadowed by the deep-learning era. This phase is the bridge to neuro-symbolic.",
    modules: [
      {
        id: "9.1", title: "PAIP — Norvig's Tour",
        tags: ["ai", "core"],
        time: "12-15h (across 2 weeks)",
        goal: "Read Paradigms of AI Programming and type in the code.",
        concepts: [
          { name: "Why PAIP", explanation: "Peter Norvig's 1992 book is still the best applied book for symbolic AI in CL. Free PDF on his site. The code is exemplary — reads like English, runs efficiently." },
          { name: "Recommended path through the book", explanation: "ch. 1-2 (skim — basics), 4 (GPS — symbolic problem solver), 5-6 (ELIZA → pattern matching), 8 (symbolic mathematics), 11 (Prolog interpreter), 12 (compiling Prolog), 14 (knowledge representation), 17 (constraint propagation)." },
          { name: "What to skip", explanation: "ch. 3 (overview of CL — you have it), 16 (object-oriented PAIP — predates CLOS standardization, dated). The natural language chapters are interesting but optional." },
          { name: "Pattern matcher (ch. 5-6)", explanation: "The single most reusable artifact in the book. Implements unification with variables, used in ELIZA, GPS, Prolog. Build it once; reuse forever." },
          { name: "Prolog interpreter (ch. 11)", explanation: "Implementing Prolog teaches unification and backtracking deeply. Norvig's version is ~200 lines. Build it from scratch, then read his." }
        ],
        exercises: [
          { difficulty: "easy", title: "ELIZA",
            description: "Type in PAIP's ELIZA from ch. 5-6. Run it. Add three new pattern-response rules of your own. Note how the pattern matcher composes." },
          { difficulty: "standard", title: "Prolog ch. 11",
            description: "Implement the PAIP Prolog interpreter. Test with classic family-tree queries: parent/2, ancestor/2. Verify that the unification handles cycles and that backtracking exhausts all solutions." },
          { difficulty: "stretch", title: "Compile your Prolog",
            description: "Read PAIP ch. 12. Implement the compilation step that turns a Prolog clause into a closure. Benchmark against the interpreted version on a non-trivial query." }
        ],
        resources: ["Norvig, PAIP — full text free at norvig.com", "Github mirror of code: norvig/paip-lisp"]
      },
      {
        id: "9.2", title: "Pattern Matching as a Tool",
        tags: ["ai", "core"],
        time: "3-4h",
        goal: "Pattern matching shows up everywhere in symbolic AI. Master both the from-scratch (PAIP) and the modern library (trivia) flavors.",
        concepts: [
          { name: "PAIP-style matcher", explanation: "Variables prefixed with ? match anything and bind. Constants must match exactly. Returns a binding alist or :no-match. Foundation for unification." },
          { name: "trivia (modern CL)", explanation: "Optimized destructuring matcher. (match x ((list a b) ...) ((cons a _) ...)). Compiled to efficient dispatch. No unification — strictly destructuring." },
          { name: "Unification vs matching", explanation: "Pattern matching is one-way: pattern with variables matches data without. Unification is symmetric: both sides have variables, find bindings that make them equal. PAIP ch. 11 implements unification." },
          { name: "Patterns in production", explanation: "Use trivia for ordinary destructuring. Use a unification engine (your own from PAIP, or a library) for AI workloads with variable-on-both-sides matching." }
        ],
        exercises: [
          { difficulty: "easy", title: "PAIP matcher from memory",
            description: "Without reopening PAIP, implement a one-way pattern matcher: (match '(?x foo ?y) '(a foo b)) → ((?X . A) (?Y . B)). Handle :no-match. Then check against the book." },
          { difficulty: "standard", title: "Triple-store query",
            description: "Build an in-memory triple store (list of (subject predicate object) triples). Implement (query pattern) returning all binding-sets that match. Patterns use ?-prefixed variables. Test with a small ontology." },
          { difficulty: "stretch", title: "Unification full",
            description: "Extend your matcher to bidirectional unification: variables on both sides. Handle the occurs check. Verify (unify '(?x ?y) '(?y a)) yields a consistent binding." }
        ],
        resources: ["PAIP ch. 5-6 and 11", "trivia on GitHub"]
      },
      {
        id: "9.3", title: "Forward-Chaining Rule Engine",
        tags: ["ai"],
        time: "5h",
        goal: "Build the classical RETE-lite — facts in working memory, rules with LHS patterns and RHS actions, inference loop.",
        concepts: [
          { name: "Working memory", explanation: "A set of facts (often triples). Add facts incrementally. Each addition can trigger rule firings." },
          { name: "Rule structure", explanation: "(defrule rule-name (lhs-patterns) -> (rhs-actions)). LHS is a conjunction of patterns to match against working memory; RHS asserts new facts or runs side effects." },
          { name: "The inference loop", explanation: "While unfired rule matches exist: pick one (by recency, salience, or specificity), execute its RHS, repeat. Terminates when no new matches arise." },
          { name: "RETE basics", explanation: "Naive matching re-checks every rule on every fact change — quadratic. RETE compiles rules into a discrimination network that incrementally updates matches. Forgy's 1982 paper is the canonical reference." },
          { name: "Truth maintenance", explanation: "When a fact is retracted, derived facts depending on it should also retract. ATMS (Assumption-Based TMS) tracks dependencies. Out of scope for a first implementation." }
        ],
        exercises: [
          { difficulty: "easy", title: "Naive forward chainer",
            description: "Build the simplest possible: list of rules, list of facts. On (forward-chain), for each rule, find all matches against current facts, apply RHS, add new facts. Loop until fixpoint." },
          { difficulty: "standard", title: "Add salience",
            description: "Rules have a :salience integer. When multiple rules match, fire the highest-salience first. Verify with a small medical-reasoning ruleset (\"if fever and rash, suspect measles, salience 10\")." },
          { difficulty: "stretch", title: "Naive RETE",
            description: "Compile rules into an alpha network (per-pattern filters) and beta network (joins between patterns). Don't aim for production quality — aim for correctness and a 10× speedup over the naive matcher on a 1000-fact base." }
        ],
        resources: ["PAIP ch. 14", "Forgy 1982 paper on RETE", "github.com/lisa-archive/lisa for reference"]
      },
      {
        id: "9.4", title: "Bridge: CL Meets ML",
        tags: ["ai", "foreign"],
        time: "5h",
        goal: "Wire CL's symbolic side to neural workloads via Python interop or native libraries.",
        concepts: [
          { name: "Caten", explanation: "A deep-learning compiler in Common Lisp. Polyhedral optimization. Active 2025-2026 development. Most ambitious modern CL ML project." },
          { name: "MGL", explanation: "Backprop, Boltzmann machines, Gaussian processes. Older but functional. Originally contributed by Ravenpack." },
          { name: "magicl", explanation: "BLAS/LAPACK bindings. The substrate for any serious linear algebra in CL." },
          { name: "py4cl / py4cl2", explanation: "Call Python from CL. (py4cl:python-eval \"1+1\") returns 2. Pass arrays back and forth. Useful for transformers, scikit-learn, anything Python." },
          { name: "cl-cuda", explanation: "Write CUDA kernels in a CL-flavored sublanguage. Compiled to actual CUDA at runtime. For when you want to JIT GPU code from CL." },
          { name: "40ants-MCP", explanation: "Build Model Context Protocol servers in CL. Expose your symbolic CL tools to LLMs as tool-callable endpoints." }
        ],
        exercises: [
          { difficulty: "easy", title: "py4cl smoke test",
            description: "(ql:quickload :py4cl). Call (py4cl:python-eval \"sum(range(100))\") → 4950. Call a numpy operation, get the result back as a CL array." },
          { difficulty: "standard", title: "magicl matrix ops",
            description: "(ql:quickload :magicl). Multiply two random 100×100 matrices. Compute eigenvalues. Compare timing to your hand-written matrix multiply from Phase 5." },
          { difficulty: "stretch", title: "Neuro-symbolic loop",
            description: "Wire your forward-chaining engine (9.3) to a Gemini API call (via Drakma + jzon). The LLM proposes candidate facts; your rule engine validates and rejects inconsistent ones; the engine asks for clarifications. Loop until convergence on a small medical case." }
        ],
        resources: ["github.com/dnaylor/Caten", "MGL on GitHub", "py4cl docs"]
      },
      {
        id: "9.5", title: "Reasoning About Reasoning",
        tags: ["ai", "meta"],
        time: "ongoing",
        goal: "The deeper end. Optional but enriching.",
        concepts: [
          { name: "ACL2", explanation: "A Lisp-based theorem prover (Boyer-Moore lineage). Verified bootloaders, Intel firmware, etc. The seriousness end of CL." },
          { name: "Cyc", explanation: "The largest commonsense knowledge-base project. Originally CL, now CycL. Largely closed-source, but the methodology papers are instructive." },
          { name: "Software Design for Flexibility", explanation: "Sussman & Hanson's recent book. Scheme not CL, but the ideas (generic procedures, propagators, partial information) translate directly." }
        ],
        exercises: [
          { difficulty: "easy", title: "ACL2 hello",
            description: "Install ACL2. Prove (defthm append-associative (equal (append (append a b) c) (append a (append b c))))." },
          { difficulty: "standard", title: "Read a Cyc paper",
            description: "Read Lenat's 'Cyc: A Large-Scale Investment in Knowledge Infrastructure'. Note the ontology design decisions. Sketch how you'd represent one of his examples in your triple store." },
          { difficulty: "stretch", title: "Implement a propagator",
            description: "Read SDF ch. 7. Implement a small propagator network: cells holding partial information, cells connected by relations, updates propagating bidirectionally. Test on a constraint satisfaction problem (Sudoku, perhaps)." }
        ],
        resources: ["ACL2 at cs.utexas.edu/users/moore/acl2", "Sussman & Hanson, Software Design for Flexibility (MIT Press 2021)"]
      }
    ]
  },
  {
    id: 10, title: "Coalton: Typed CL",
    subtitle: "Hindley-Milner inside Lisp",
    time: "2 weeks",
    blurb: "For parts of your codebase where you want types and type classes without leaving the CL image.",
    modules: [
      {
        id: "10.1", title: "Coalton",
        tags: ["types"],
        time: "5-6h",
        goal: "Write Coalton fluently. Know when to reach for it vs plain CL.",
        concepts: [
          { name: "What Coalton is", explanation: "An embedded statically-typed functional language inside CL. ML-style with type classes (like Haskell). Compiles to native CL. As of March 2026, in 0.2 preview, moving toward 1.0." },
          { name: "0.2 breaking changes", explanation: "Fixed-arity functions (no implicit currying) — better type errors, less hidden allocation. VOID as the marker for zero inputs/outputs. Use the new syntax going forward." },
          { name: "(coalton-toplevel ...)", explanation: "Wrap Coalton definitions in this form inside a CL file. (coalton-toplevel (declare add (Integer -> Integer -> Integer)) (define (add x y) (+ x y)))." },
          { name: "Type classes and ADTs", explanation: "(define-type (Maybe :a) Nothing (Just :a)). Type classes: (define-class (Eq :a) (== :a -> :a -> Boolean)). (define-instance (Eq Integer) (define (== x y) (lisp Boolean (x y) (cl:= x y))))." },
          { name: "Lisp interop", explanation: "(lisp Type (var-bindings) cl-code). Embed CL inside Coalton. (coalton expr) the other direction. Types must be respected at the boundary." },
          { name: "When to choose Coalton", explanation: "Pure, performance-sensitive, well-typed kernels. Anything with complex ADT manipulation. NOT for code that needs CLOS, macros, or heavy runtime introspection — stay in CL there." }
        ],
        exercises: [
          { difficulty: "easy", title: "Symbolic differentiation",
            description: "Type in the symbolic-differentiation example from the Coalton README. Run it. Add a case for COS." },
          { difficulty: "standard", title: "Bind local-time",
            description: "Wrap CL's local-time library in Coalton: a TIMESTAMP type, functions like NOW, FORMAT, ADD-SECONDS. Use (lisp ...) for the calls. Test with proper types at the boundary." },
          { difficulty: "stretch", title: "Type class with two instances",
            description: "Define (define-class (Container :c) (empty :c) (insert :a -> :c -> :c) (to-list :c -> List :a)). Provide instances for List and a custom Tree type. Verify polymorphic functions over Container work." }
        ],
        resources: ["coalton-lang.github.io", "github.com/coalton-lang/coalton", "0.2 preview blog post (March 2026)"]
      }
    ]
  },
  {
    id: 11, title: "Hero Zone",
    subtitle: "Beyond the curriculum",
    time: "ongoing",
    blurb: "Once you've absorbed the prior phases, depth is a matter of compounding interest.",
    modules: [
      {
        id: "11.1", title: "The MOP, Properly",
        tags: ["meta", "clos"],
        time: "10-15h",
        goal: "Read AMOP and implement a non-trivial MOP extension.",
        concepts: [
          { name: "Read AMOP cover to cover", explanation: "Kiczales, des Rivières, Bobrow, The Art of the Metaobject Protocol. Dense but rewarding. By chapter 5 you'll see how CLOS implements itself." },
          { name: "Slot-access protocols", explanation: "SLOT-VALUE-USING-CLASS, (SETF SLOT-VALUE-USING-CLASS), SLOT-BOUNDP-USING-CLASS. Specialize on (metaclass class slot-definition) to intercept all slot accesses." },
          { name: "Class-finalization", explanation: "Classes aren't fully usable until finalized. COMPUTE-CLASS-PRECEDENCE-LIST, COMPUTE-SLOTS, ENSURE-CLASS-USING-CLASS. Override these to change inheritance semantics." },
          { name: "Generic-function dispatch", explanation: "COMPUTE-DISCRIMINATING-FUNCTION generates the dispatch logic. You can subclass STANDARD-GENERIC-FUNCTION and override it for custom dispatch (e.g., predicate dispatch, content-based dispatch)." }
        ],
        exercises: [
          { difficulty: "easy", title: "Audit metaclass",
            description: "Implement a metaclass AUDIT-CLASS that, via SLOT-VALUE-USING-CLASS, logs every slot read with timestamp and class name. Verify it doesn't break ordinary CLOS code." },
          { difficulty: "standard", title: "Persistent metaclass",
            description: "Implement a metaclass PERSISTENT-CLASS where any slot mutation also writes to a database. Build on top of cl-sqlite. Test that two SBCL sessions see the same data." },
          { difficulty: "stretch", title: "Predicate dispatch",
            description: "Subclass STANDARD-GENERIC-FUNCTION to support methods specialized by predicates (instead of types). (defmethod foo ((x (when (> x 10)))) ...). Override COMPUTE-DISCRIMINATING-FUNCTION." }
        ],
        resources: ["AMOP (out of print but PDFs circulate)", "closer-mop"]
      },
      {
        id: "11.2", title: "Read SBCL",
        tags: ["meta"],
        time: "ongoing",
        goal: "Pick one self-contained piece of SBCL and study it deeply.",
        concepts: [
          { name: "Approachable starting points", explanation: "src/code/format.lisp (FORMAT implementation), src/code/pprint.lisp (pretty printer), src/code/loop.lisp (LOOP expander). Each is a non-trivial CL program with strong commentary." },
          { name: "The compiler", explanation: "src/compiler/ — much harder. Start with srctran.lisp (source transforms — small, demonstrative) before attempting the IR or codegen." },
          { name: "Why this is worth doing", explanation: "Reading production CL teaches idioms you won't see in tutorials. Also: SBCL is itself written in CL, so you can hack it from inside SBCL (REPL-driven SBCL development is real)." }
        ],
        exercises: [
          { difficulty: "easy", title: "Find and trace",
            description: "(sb-introspect:find-definition-sources-by-name 'list :function) → returns source location. Open the file. Read." },
          { difficulty: "standard", title: "Annotated read of one file",
            description: "Pick src/code/format.lisp. Read it cover to cover. Write a 1-page summary of how the directive dispatch works." },
          { difficulty: "stretch", title: "Patch SBCL",
            description: "Pick a small open issue from sbcl/bugs (the SBCL bug tracker). Build SBCL from source. Fix it. Submit a patch via the mailing list." }
        ],
        resources: ["github.com/sbcl/sbcl", "SBCL internals manual"]
      },
      {
        id: "11.3", title: "Contribute",
        tags: ["meta"],
        time: "ongoing",
        goal: "Produce something the community uses.",
        concepts: [
          { name: "Library", explanation: "Write a focused library solving one problem. Quicklisp accepts new submissions monthly via Zach Beane (or use ocicl for faster turnaround)." },
          { name: "Article or talk", explanation: "Reddit's r/Common_Lisp, the European Lisp Symposium (ELS) annual conference. The ELS bar is approachable for a solid practical talk." },
          { name: "Bug reports", explanation: "Filing a non-trivial SBCL bug report with a minimal reproducer is a real contribution. Most CL libraries are maintained by individuals who appreciate quality reports." }
        ],
        exercises: [
          { difficulty: "easy", title: "Contribute a docs PR",
            description: "Find any active CL library on GitHub. Improve one section of its README or docstrings. Submit a PR." },
          { difficulty: "standard", title: "Publish a small lib",
            description: "Wrap something small (a JSON-LD parser, a Slack webhook client, a postcode validator). Publish to GitHub. Submit to Quicklisp via the ql-help mailing list." },
          { difficulty: "stretch", title: "ELS submission",
            description: "Write a 6-10 page paper or experience report on something you built. Submit to the next European Lisp Symposium." }
        ],
        resources: ["european-lisp-symposium.org", "Quicklisp submission instructions"]
      },
      {
        id: "11.4", title: "Capstone — Cajal-Aligned",
        tags: ["ai", "core", "clos", "macros"],
        time: "3-5 weeks",
        goal: "Build a complete, useful piece of software combining everything.",
        concepts: [
          { name: "What to build", explanation: "A Socratic-rule-engine prototype designed to plug into Cajal Foundations. Combines CLOS, macros, conditions/restarts, ASDF, testing, HTTP, JSON, and your Phase 9 symbolic AI work." },
          { name: "Components", explanation: "Knowledge ingestion (load JSON of medical concepts into CLOS), question-pattern DSL (DEFQUESTION macro), forward-chaining selection rules (DEFRULE macro), adaptive logic (Bloom-level tracking), LLM integration (Gemini via HTTP+jzon), persistence (cl-store or shasht), Parachute test suite, CLI binary." },
          { name: "Why it matters", explanation: "Produces a CL reference implementation of the rule-engine layer that can later be ported, embedded via FFI, or kept as a thinking sketch alongside your TypeScript/Cloud Functions main stack." }
        ],
        exercises: [
          { difficulty: "easy", title: "Project skeleton",
            description: "ASDF project with src/, tests/, docs/. Three packages: cajal/data, cajal/rules, cajal/cli. Skeleton DEFCLASS for CONCEPT and LEARNER. Parachute test that loads." },
          { difficulty: "standard", title: "Rule engine + DEFRULE macro",
            description: "Implement the DEFRULE macro and the inference loop (from 9.3). Add three sample rules for question selection (e.g., 'if low mastery, drop to prerequisite')." },
          { difficulty: "stretch", title: "Full system",
            description: "Wire LLM call, persistence, CLI. Save and restore a learner's state across sessions. Run a 5-question session in the terminal. Build a binary. Test the binary on a clean machine." }
        ],
        resources: ["All prior phases"]
      }
    ]
  }
];

/* ============================================================
   ADAPTIVE LOGIC
   ============================================================ */

const FOCUS_PROFILES = {
  "symbolic-ai": {
    label: "Symbolic AI",
    essential: ["core", "ai", "macros", "clos"],
    recommended: ["meta", "types"],
    optional: ["web", "performance", "foreign"]
  },
  "web-apps": {
    label: "Web & Applications",
    essential: ["core", "web", "clos", "macros"],
    recommended: ["performance", "foreign"],
    optional: ["ai", "types", "meta"]
  },
  "performance": {
    label: "Performance & Systems",
    essential: ["core", "performance", "types", "clos", "foreign"],
    recommended: ["macros", "meta"],
    optional: ["web", "ai"]
  },
  "type-theory": {
    label: "Type Theory & Coalton",
    essential: ["core", "types", "macros", "clos", "meta"],
    recommended: ["performance", "ai"],
    optional: ["web", "foreign"]
  },
  "explore-all": {
    label: "Comprehensive (all of it)",
    essential: ["core", "ai", "macros", "clos", "performance", "types", "web", "foreign", "meta"],
    recommended: [],
    optional: []
  }
};

function moduleRelevance(module, profile) {
  if (!profile?.focus) return "recommended";
  const fp = FOCUS_PROFILES[profile.focus];
  if (!fp) return "recommended";
  const tags = module.tags || [];
  if (tags.some(t => fp.essential.includes(t))) return "essential";
  if (tags.some(t => fp.recommended.includes(t))) return "recommended";
  return "optional";
}

/* ============================================================
   STORAGE
   ============================================================ */

async function loadProgress() {
  try {
    const r = await window.storage.get("cl-progress");
    return r ? JSON.parse(r.value) : {};
  } catch { return {}; }
}
async function saveProgress(p) {
  try { await window.storage.set("cl-progress", JSON.stringify(p)); } catch {}
}
async function loadProfile() {
  try {
    const r = await window.storage.get("cl-profile");
    return r ? JSON.parse(r.value) : null;
  } catch { return null; }
}
async function saveProfile(p) {
  try { await window.storage.set("cl-profile", JSON.stringify(p)); } catch {}
}
async function loadTheme() {
  try {
    const r = await window.storage.get("cl-theme");
    return r ? r.value : "light";
  } catch { return "light"; }
}
async function saveTheme(t) {
  try { await window.storage.set("cl-theme", t); } catch {}
}

/* ============================================================
   LISP CODE HIGHLIGHTING (minimal)
   ============================================================ */

function highlightLisp(code) {
  // very light coloring — strings, comments, parens, keywords
  const out = [];
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === ";") {
      let j = i;
      while (j < code.length && code[j] !== "\n") j++;
      out.push({ t: "c", v: code.slice(i, j) });
      i = j;
    } else if (ch === '"') {
      let j = i + 1;
      while (j < code.length && code[j] !== '"') {
        if (code[j] === "\\") j++;
        j++;
      }
      j = Math.min(j + 1, code.length);
      out.push({ t: "s", v: code.slice(i, j) });
      i = j;
    } else if (ch === "(" || ch === ")") {
      out.push({ t: "p", v: ch });
      i++;
    } else if (/\s/.test(ch)) {
      let j = i;
      while (j < code.length && /\s/.test(code[j])) j++;
      out.push({ t: "w", v: code.slice(i, j) });
      i = j;
    } else {
      let j = i;
      while (j < code.length && !/[\s()"]/.test(code[j])) j++;
      const v = code.slice(i, j);
      if (/^:/.test(v)) out.push({ t: "k", v });
      else if (/^\?/.test(v)) out.push({ t: "v", v });
      else out.push({ t: "n", v });
      i = j;
    }
  }
  return out;
}

const LISP_COLORS = {
  light: { c: "#9c8b6e", s: "#7a4a25", p: "#8b2914", k: "#2d5666", v: "#7a4a25", n: "#1a1814", w: "#1a1814" },
  dark:  { c: "#7a6e5c", s: "#d9986b", p: "#c97160", k: "#6ba0b0", v: "#d9986b", n: "#ede5d3", w: "#ede5d3" }
};

/* ============================================================
   CAJAL NEURON DECORATION (svg)
   ============================================================ */

const NeuronOrnament = ({ size = 48, stroke = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke={stroke} strokeWidth="0.6" opacity="0.55">
    <circle cx="50" cy="50" r="6" />
    <circle cx="50" cy="50" r="3" fill={stroke} stroke="none" />
    {[0, 60, 120, 180, 240, 300].map(a => {
      const rad = (a * Math.PI) / 180;
      const x1 = 50 + Math.cos(rad) * 6;
      const y1 = 50 + Math.sin(rad) * 6;
      const x2 = 50 + Math.cos(rad) * 35;
      const y2 = 50 + Math.sin(rad) * 35;
      const cx = 50 + Math.cos(rad + 0.3) * 22;
      const cy = 50 + Math.sin(rad + 0.3) * 22;
      return (
        <g key={a}>
          <path d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`} />
          <circle cx={x2} cy={y2} r="1.2" fill={stroke} stroke="none" />
          {[0.3, 0.6, 0.9].map((t, i) => {
            const bx = 50 + Math.cos(rad + 0.3 * (t - 0.5)) * (8 + 25 * t);
            const by = 50 + Math.sin(rad + 0.3 * (t - 0.5)) * (8 + 25 * t);
            const tw = 6 - i * 1.5;
            const ang = rad + Math.PI / 2 + (i % 2 ? 0.4 : -0.4);
            return (
              <line key={i} x1={bx} y1={by}
                x2={bx + Math.cos(ang) * tw}
                y2={by + Math.sin(ang) * tw} />
            );
          })}
        </g>
      );
    })}
  </svg>
);

const SectionDivider = ({ stroke }) => (
  <svg width="100%" height="20" viewBox="0 0 200 20" preserveAspectRatio="none" className="my-6">
    <line x1="0" y1="10" x2="80" y2="10" stroke={stroke} strokeWidth="0.5" />
    <circle cx="100" cy="10" r="2" fill={stroke} />
    <circle cx="100" cy="10" r="5" fill="none" stroke={stroke} strokeWidth="0.5" />
    <line x1="120" y1="10" x2="200" y2="10" stroke={stroke} strokeWidth="0.5" />
  </svg>
);

/* ============================================================
   THEME
   ============================================================ */

const THEMES = {
  light: {
    bg: "#faf6ee",
    bgSubtle: "#f0e9d8",
    bgCard: "#fffaf0",
    text: "#1a1814",
    textMuted: "#6b6657",
    textFaint: "#9c937e",
    accent: "#8b2914",
    accentSoft: "#c97160",
    secondary: "#2d5666",
    border: "#d9cdb0",
    borderStrong: "#a89878",
    rule: "#bfae8a",
  },
  dark: {
    bg: "#1a1814",
    bgSubtle: "#252118",
    bgCard: "#2d2922",
    text: "#ede5d3",
    textMuted: "#9c937e",
    textFaint: "#6b6657",
    accent: "#c97160",
    accentSoft: "#8b2914",
    secondary: "#6ba0b0",
    border: "#3d3a30",
    borderStrong: "#5d5848",
    rule: "#5d5848",
  }
};

/* ============================================================
   COMPONENTS
   ============================================================ */

function CodeBlock({ code, theme }) {
  const tokens = highlightLisp(code);
  const colors = LISP_COLORS[theme === "dark" ? "dark" : "light"];
  return (
    <pre className="overflow-x-auto p-3 my-2 text-sm rounded"
      style={{
        backgroundColor: THEMES[theme].bgSubtle,
        border: `1px solid ${THEMES[theme].border}`,
        fontFamily: "'JetBrains Mono', ui-monospace, monospace",
        lineHeight: 1.5
      }}>
      <code>
        {tokens.map((t, i) => (
          <span key={i} style={{ color: colors[t.t] || colors.n, fontStyle: t.t === "c" ? "italic" : "normal" }}>
            {t.v}
          </span>
        ))}
      </code>
    </pre>
  );
}

function StatusIcon({ status, size = 18, theme }) {
  const T = THEMES[theme];
  if (status === "completed") return <CheckCircle2 size={size} style={{ color: T.accent }} />;
  if (status === "in-progress") return <CircleDot size={size} style={{ color: T.secondary }} />;
  return <Circle size={size} style={{ color: T.textFaint }} />;
}

function DifficultyDots({ level, theme }) {
  const T = THEMES[theme];
  const filled = level === "easy" ? 1 : level === "standard" ? 2 : 3;
  const colors = level === "easy" ? T.secondary : level === "standard" ? T.text : T.accent;
  return (
    <span className="inline-flex gap-0.5 items-center">
      {[0, 1, 2].map(i => (
        <span key={i}
          className="inline-block rounded-full"
          style={{
            width: 6, height: 6,
            backgroundColor: i < filled ? colors : "transparent",
            border: `1px solid ${colors}`,
            opacity: i < filled ? 1 : 0.3
          }} />
      ))}
      <span className="ml-1.5 text-xs uppercase tracking-wider" style={{ color: T.textMuted, fontFamily: "'JetBrains Mono', monospace", fontSize: 10 }}>
        {level}
      </span>
    </span>
  );
}

function RelevanceBadge({ relevance, theme }) {
  const T = THEMES[theme];
  const config = {
    essential: { label: "Essential", bg: T.accent, color: "#fffaf0" },
    recommended: { label: "Recommended", bg: T.secondary, color: "#fffaf0" },
    optional: { label: "Optional", bg: "transparent", color: T.textMuted, border: T.border }
  }[relevance];
  return (
    <span className="inline-block px-2 py-0.5 text-xs uppercase tracking-wider"
      style={{
        backgroundColor: config.bg,
        color: config.color,
        border: config.border ? `1px solid ${config.border}` : "none",
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 10,
        letterSpacing: "0.1em"
      }}>
      {config.label}
    </span>
  );
}

function ProgressRing({ pct, size = 36, theme }) {
  const T = THEMES[theme];
  const r = (size - 4) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r}
        stroke={T.border} strokeWidth="2" fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r}
        stroke={T.accent} strokeWidth="2" fill="none"
        strokeDasharray={`${c * pct} ${c}`} strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.4s" }} />
    </svg>
  );
}

/* ============================================================
   PROFILE WIZARD
   ============================================================ */

function ProfileWizard({ theme, onSubmit, initial }) {
  const T = THEMES[theme];
  const [level, setLevel] = useState(initial?.level || null);
  const [focus, setFocus] = useState(initial?.focus || null);
  const [time, setTime] = useState(initial?.time || null);

  const canSubmit = level && focus && time;

  const Q = ({ title, options, value, onChange }) => (
    <div className="mb-8">
      <h3 className="text-lg mb-4" style={{ fontFamily: "'Cormorant Garamond', serif", color: T.text }}>{title}</h3>
      <div className="space-y-2">
        {options.map(o => (
          <button key={o.value}
            onClick={() => onChange(o.value)}
            className="w-full text-left px-4 py-3 rounded transition-all"
            style={{
              backgroundColor: value === o.value ? T.accent : T.bgCard,
              color: value === o.value ? "#fffaf0" : T.text,
              border: `1px solid ${value === o.value ? T.accent : T.border}`,
              fontFamily: "'EB Garamond', serif"
            }}>
            <div className="font-medium">{o.label}</div>
            {o.hint && <div className="text-sm mt-1" style={{ opacity: 0.75 }}>{o.hint}</div>}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto py-12 px-6">
      <div className="text-center mb-10">
        <NeuronOrnament size={56} stroke={T.accent} />
        <h2 className="text-3xl mt-4" style={{ fontFamily: "'Cormorant Garamond', serif", color: T.text, letterSpacing: "0.02em" }}>
          Calibrate the path
        </h2>
        <p className="mt-2 text-sm" style={{ color: T.textMuted, fontFamily: "'EB Garamond', serif", fontStyle: "italic" }}>
          Three questions. The syllabus marks each module Essential / Recommended / Optional based on your answers — you can change later.
        </p>
      </div>

      <Q title="Where are you starting from?" value={level} onChange={setLevel} options={[
        { value: "primitives", label: "I know the primitives", hint: "cons, car, cdr, lambda, let, recursion. Just dabbled." },
        { value: "intermediate", label: "I've shipped CL before", hint: "Familiar with packages, defun, basic CLOS. Some macros." },
        { value: "from-other-lisp", label: "I know another Lisp", hint: "Scheme, Clojure, Racket, Emacs Lisp. Translating to CL." }
      ]} />

      <Q title="What are you optimizing for?" value={focus} onChange={setFocus} options={[
        { value: "symbolic-ai", label: "Symbolic AI", hint: "Pattern matching, rule engines, knowledge representation, neuro-symbolic systems." },
        { value: "web-apps", label: "Web & applications", hint: "Build deployable services, REST APIs, server-rendered apps." },
        { value: "performance", label: "Performance & systems", hint: "Type declarations, FFI, profiling, ship native binaries." },
        { value: "type-theory", label: "Types & metaprogramming", hint: "Coalton, MOP, advanced macros, type system depth." },
        { value: "explore-all", label: "Comprehensive — all of it", hint: "I want the full curriculum without prioritization." }
      ]} />

      <Q title="How much time per week?" value={time} onChange={setTime} options={[
        { value: "light", label: "Light — under 3 hours", hint: "Background pace. Stretch the timeline." },
        { value: "medium", label: "Medium — 3 to 7 hours", hint: "Default. The phase estimates assume this." },
        { value: "intense", label: "Intense — 7+ hours", hint: "Compressed. Halve the per-phase times." }
      ]} />

      <div className="flex justify-end mt-10">
        <button
          disabled={!canSubmit}
          onClick={() => onSubmit({ level, focus, time })}
          className="px-6 py-3 transition-all"
          style={{
            backgroundColor: canSubmit ? T.accent : T.border,
            color: canSubmit ? "#fffaf0" : T.textFaint,
            cursor: canSubmit ? "pointer" : "not-allowed",
            fontFamily: "'EB Garamond', serif",
            fontSize: 16,
            border: "none"
          }}>
          Begin <ArrowRight size={16} className="inline ml-2" />
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   MODULE CARD
   ============================================================ */

function ModuleCard({ module, phase, theme, progress, profile, onToggleExercise, onToggleStatus, expanded, onExpand }) {
  const T = THEMES[theme];
  const relevance = moduleRelevance(module, profile);
  const moduleProgress = progress[module.id] || { status: "not-started", exercises: {} };
  const exDone = Object.values(moduleProgress.exercises || {}).filter(Boolean).length;
  const exTotal = module.exercises.length;
  const exPct = exTotal > 0 ? exDone / exTotal : 0;

  return (
    <div className="mb-4 transition-all"
      style={{
        backgroundColor: T.bgCard,
        border: `1px solid ${expanded ? T.borderStrong : T.border}`,
        borderRadius: 4
      }}>
      <button
        onClick={onExpand}
        className="w-full text-left px-5 py-4 flex items-start gap-4 cursor-pointer hover:bg-opacity-50 transition-colors"
        style={{ backgroundColor: "transparent" }}>
        <StatusIcon status={moduleProgress.status} theme={theme} />
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <div>
              <span className="text-xs" style={{ color: T.textFaint, fontFamily: "'JetBrains Mono', monospace" }}>{module.id}</span>
              <span className="ml-3 text-xl" style={{ fontFamily: "'Cormorant Garamond', serif", color: T.text, letterSpacing: "0.01em" }}>
                {module.title}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <RelevanceBadge relevance={relevance} theme={theme} />
              <span className="text-xs" style={{ color: T.textMuted, fontFamily: "'JetBrains Mono', monospace" }}>{module.time}</span>
              <ChevronDown size={18} style={{
                color: T.textMuted,
                transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.2s"
              }} />
            </div>
          </div>
          <p className="mt-1 text-sm" style={{ color: T.textMuted, fontFamily: "'EB Garamond', serif", fontStyle: "italic" }}>
            {module.goal}
          </p>
          {exTotal > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 h-1 rounded-full" style={{ backgroundColor: T.border }}>
                <div className="h-full rounded-full" style={{ backgroundColor: T.accent, width: `${exPct * 100}%`, transition: "width 0.3s" }} />
              </div>
              <span className="text-xs" style={{ color: T.textFaint, fontFamily: "'JetBrains Mono', monospace" }}>
                {exDone}/{exTotal}
              </span>
            </div>
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 pt-2" style={{ borderTop: `1px solid ${T.border}` }}>
          {/* Status controls */}
          <div className="flex gap-2 my-3 pt-3">
            {["not-started", "in-progress", "completed"].map(s => (
              <button key={s}
                onClick={() => onToggleStatus(module.id, s)}
                className="px-3 py-1 text-xs rounded transition-all"
                style={{
                  backgroundColor: moduleProgress.status === s ? T.text : "transparent",
                  color: moduleProgress.status === s ? T.bg : T.textMuted,
                  border: `1px solid ${moduleProgress.status === s ? T.text : T.border}`,
                  fontFamily: "'JetBrains Mono', monospace",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em"
                }}>
                {s.replace("-", " ")}
              </button>
            ))}
          </div>

          {/* Concepts */}
          <h4 className="mt-5 mb-3 text-sm uppercase tracking-widest" style={{ color: T.secondary, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.15em", fontSize: 11 }}>
            Concepts
          </h4>
          <ul className="space-y-3">
            {module.concepts.map((c, i) => (
              <li key={i} className="pl-4" style={{ borderLeft: `2px solid ${T.rule}` }}>
                <div style={{ fontFamily: "'EB Garamond', serif", color: T.text, fontSize: 16 }}>
                  <span className="font-semibold">{c.name}</span>
                  <span style={{ color: T.textMuted }}> — {c.explanation}</span>
                </div>
              </li>
            ))}
          </ul>

          {/* Exercises */}
          <h4 className="mt-6 mb-3 text-sm uppercase tracking-widest" style={{ color: T.secondary, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.15em", fontSize: 11 }}>
            Exercises
          </h4>
          <div className="space-y-3">
            {module.exercises.map((ex, i) => {
              const done = !!moduleProgress.exercises?.[i];
              return (
                <div key={i}
                  className="p-3 rounded transition-all"
                  style={{
                    backgroundColor: done ? T.bgSubtle : "transparent",
                    border: `1px solid ${T.border}`,
                    opacity: done ? 0.7 : 1
                  }}>
                  <div className="flex items-start gap-3">
                    <button onClick={() => onToggleExercise(module.id, i)} className="mt-0.5 flex-shrink-0">
                      {done
                        ? <CheckCircle2 size={20} style={{ color: T.accent }} />
                        : <Circle size={20} style={{ color: T.textFaint }} />}
                    </button>
                    <div className="flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span style={{
                          fontFamily: "'EB Garamond', serif",
                          color: T.text,
                          fontSize: 16,
                          fontWeight: 600,
                          textDecoration: done ? "line-through" : "none"
                        }}>{ex.title}</span>
                        <DifficultyDots level={ex.difficulty} theme={theme} />
                      </div>
                      <p className="mt-1 text-sm" style={{ color: T.textMuted, fontFamily: "'EB Garamond', serif", lineHeight: 1.55 }}>
                        {ex.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Resources */}
          {module.resources?.length > 0 && (
            <>
              <h4 className="mt-6 mb-2 text-sm uppercase tracking-widest" style={{ color: T.secondary, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.15em", fontSize: 11 }}>
                Resources
              </h4>
              <ul className="text-sm space-y-1" style={{ color: T.textMuted, fontFamily: "'EB Garamond', serif", fontStyle: "italic" }}>
                {module.resources.map((r, i) => <li key={i}>· {r}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   MAIN APP
   ============================================================ */

export default function CommonLispSyllabus() {
  const [theme, setTheme] = useState("light");
  const [progress, setProgress] = useState({});
  const [profile, setProfile] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [showProfileWizard, setShowProfileWizard] = useState(false);
  const [activePhase, setActivePhase] = useState(0);
  const [expanded, setExpanded] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // all, essential, recommended, in-progress, completed

  // Load Google Fonts
  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Cormorant+Garamond:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    return () => { try { document.head.removeChild(link); } catch {} };
  }, []);

  // Load state on mount
  useEffect(() => {
    (async () => {
      const [p, prof, t] = await Promise.all([loadProgress(), loadProfile(), loadTheme()]);
      setProgress(p);
      setProfile(prof);
      setTheme(t);
      if (!prof) setShowProfileWizard(true);
      setLoaded(true);
    })();
  }, []);

  const T = THEMES[theme];

  const handleProfileSubmit = (newProfile) => {
    setProfile(newProfile);
    saveProfile(newProfile);
    setShowProfileWizard(false);
  };

  const toggleExercise = (modId, exIdx) => {
    setProgress(prev => {
      const mp = prev[modId] || { status: "not-started", exercises: {} };
      const newExercises = { ...mp.exercises, [exIdx]: !mp.exercises?.[exIdx] };
      const allDone = SYLLABUS.flatMap(p => p.modules).find(m => m.id === modId)
        ?.exercises.every((_, i) => newExercises[i]);
      const someDone = Object.values(newExercises).some(Boolean);
      const newStatus = allDone ? "completed" : someDone ? "in-progress" : "not-started";
      const next = { ...prev, [modId]: { status: newStatus, exercises: newExercises } };
      saveProgress(next);
      return next;
    });
  };

  const toggleStatus = (modId, status) => {
    setProgress(prev => {
      const mp = prev[modId] || { exercises: {} };
      const next = { ...prev, [modId]: { ...mp, status } };
      saveProgress(next);
      return next;
    });
  };

  const toggleExpand = (modId) => {
    setExpanded(e => ({ ...e, [modId]: !e[modId] }));
  };

  const handleThemeToggle = () => {
    const newT = theme === "light" ? "dark" : "light";
    setTheme(newT);
    saveTheme(newT);
  };

  const resetProgress = async () => {
    if (confirm("Reset all progress? This cannot be undone.")) {
      setProgress({});
      await saveProgress({});
    }
  };

  // Stats
  const allModules = useMemo(() => SYLLABUS.flatMap(p => p.modules), []);
  const totalExercises = useMemo(() => allModules.reduce((s, m) => s + m.exercises.length, 0), [allModules]);
  const doneExercises = useMemo(() =>
    allModules.reduce((s, m) => {
      const mp = progress[m.id] || { exercises: {} };
      return s + Object.values(mp.exercises || {}).filter(Boolean).length;
    }, 0), [progress, allModules]);
  const completedModules = useMemo(() =>
    allModules.filter(m => progress[m.id]?.status === "completed").length, [progress, allModules]);
  const overallPct = totalExercises > 0 ? doneExercises / totalExercises : 0;

  // Recommendation: next module
  const nextRecommended = useMemo(() => {
    if (!profile) return null;
    for (const phase of SYLLABUS) {
      for (const m of phase.modules) {
        const status = progress[m.id]?.status;
        const rel = moduleRelevance(m, profile);
        if (status !== "completed" && (rel === "essential" || rel === "recommended")) {
          return { module: m, phase };
        }
      }
    }
    return null;
  }, [profile, progress]);

  // Filter modules in current phase
  const visibleModules = useMemo(() => {
    const phase = SYLLABUS[activePhase];
    if (!phase) return [];
    return phase.modules.filter(m => {
      if (search) {
        const q = search.toLowerCase();
        if (!m.title.toLowerCase().includes(q) &&
            !m.goal.toLowerCase().includes(q) &&
            !m.concepts.some(c => c.name.toLowerCase().includes(q) || c.explanation.toLowerCase().includes(q))) {
          return false;
        }
      }
      const rel = moduleRelevance(m, profile);
      const status = progress[m.id]?.status || "not-started";
      if (filter === "essential" && rel !== "essential") return false;
      if (filter === "recommended" && rel === "optional") return false;
      if (filter === "in-progress" && status !== "in-progress") return false;
      if (filter === "completed" && status !== "completed") return false;
      return true;
    });
  }, [activePhase, profile, progress, search, filter]);

  // Phase progress
  const phaseProgress = useMemo(() => SYLLABUS.map(p => {
    const mods = p.modules;
    const totalEx = mods.reduce((s, m) => s + m.exercises.length, 0);
    const doneEx = mods.reduce((s, m) => {
      const mp = progress[m.id] || { exercises: {} };
      return s + Object.values(mp.exercises || {}).filter(Boolean).length;
    }, 0);
    return totalEx > 0 ? doneEx / totalEx : 0;
  }), [progress]);

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: T.bg, color: T.text, fontFamily: "'EB Garamond', serif" }}>
        <div>Loading…</div>
      </div>
    );
  }

  if (showProfileWizard) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: T.bg }}>
        <ProfileWizard theme={theme} onSubmit={handleProfileSubmit} initial={profile} />
      </div>
    );
  }

  const currentPhase = SYLLABUS[activePhase];

  return (
    <div className="min-h-screen" style={{ backgroundColor: T.bg, color: T.text, fontFamily: "'EB Garamond', serif" }}>
      {/* Header */}
      <header className="border-b" style={{ borderColor: T.border, backgroundColor: T.bg }}>
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <NeuronOrnament size={42} stroke={T.accent} />
            <div>
              <div className="text-2xl leading-tight" style={{ fontFamily: "'Cormorant Garamond', serif", letterSpacing: "0.02em" }}>
                Common Lisp
              </div>
              <div className="text-xs uppercase tracking-widest" style={{ color: T.textMuted, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.2em", fontSize: 10 }}>
                from primitives to mastery
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={() => setShowProfileWizard(true)}
              title="Reconfigure profile"
              className="p-2 rounded transition-colors"
              style={{ color: T.textMuted, border: `1px solid ${T.border}` }}>
              <Settings2 size={16} />
            </button>
            <button onClick={resetProgress}
              title="Reset all progress"
              className="p-2 rounded transition-colors"
              style={{ color: T.textMuted, border: `1px solid ${T.border}` }}>
              <RotateCcw size={16} />
            </button>
            <button onClick={handleThemeToggle}
              title="Toggle theme"
              className="p-2 rounded transition-colors"
              style={{ color: T.textMuted, border: `1px solid ${T.border}` }}>
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>

        {/* Stats bar */}
        <div className="max-w-7xl mx-auto px-6 pb-4 flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-3">
            <ProgressRing pct={overallPct} theme={theme} size={42} />
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: T.textMuted, letterSpacing: "0.05em" }}>OVERALL</div>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, color: T.text }}>
                {Math.round(overallPct * 100)}% — {doneExercises}/{totalExercises} exercises
              </div>
            </div>
          </div>
          <div style={{ height: 30, width: 1, backgroundColor: T.border }} />
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: T.textMuted, letterSpacing: "0.05em" }}>MODULES COMPLETED</div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18 }}>
              {completedModules} <span style={{ color: T.textMuted }}>of {allModules.length}</span>
            </div>
          </div>
          {profile && (
            <>
              <div style={{ height: 30, width: 1, backgroundColor: T.border }} />
              <div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: T.textMuted, letterSpacing: "0.05em" }}>FOCUS</div>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18 }}>{FOCUS_PROFILES[profile.focus]?.label}</div>
              </div>
            </>
          )}
          {nextRecommended && (
            <div className="ml-auto flex items-center gap-3 px-3 py-2 rounded"
              style={{ backgroundColor: T.bgSubtle, border: `1px solid ${T.border}` }}>
              <div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: T.textMuted, letterSpacing: "0.1em" }}>NEXT UP</div>
                <div style={{ fontFamily: "'EB Garamond', serif", fontSize: 14, color: T.text }}>
                  <span style={{ color: T.textFaint, fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>{nextRecommended.module.id}</span>{" "}
                  {nextRecommended.module.title}
                </div>
              </div>
              <button
                onClick={() => {
                  const idx = SYLLABUS.findIndex(p => p.id === nextRecommended.phase.id);
                  setActivePhase(idx);
                  setExpanded(e => ({ ...e, [nextRecommended.module.id]: true }));
                  setTimeout(() => {
                    document.getElementById(`m-${nextRecommended.module.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }, 100);
                }}
                style={{
                  backgroundColor: T.accent, color: "#fffaf0",
                  padding: "6px 12px", borderRadius: 4, border: "none",
                  fontFamily: "'EB Garamond', serif", fontSize: 13, cursor: "pointer"
                }}>
                Go <ArrowRight size={12} className="inline ml-1" />
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6 grid gap-6" style={{ gridTemplateColumns: "260px 1fr" }}>
        {/* Sidebar — phase nav */}
        <aside>
          <h3 className="text-xs uppercase tracking-widest mb-3" style={{ color: T.textMuted, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.15em", fontSize: 10 }}>
            Phases
          </h3>
          <nav className="space-y-1">
            {SYLLABUS.map((p, i) => {
              const pct = phaseProgress[i];
              const active = activePhase === i;
              return (
                <button key={p.id}
                  onClick={() => setActivePhase(i)}
                  className="w-full text-left px-3 py-2 rounded transition-all flex items-center gap-3"
                  style={{
                    backgroundColor: active ? T.bgSubtle : "transparent",
                    border: `1px solid ${active ? T.borderStrong : "transparent"}`,
                  }}>
                  <span style={{
                    fontFamily: "'JetBrains Mono', monospace", fontSize: 11,
                    color: T.textFaint, minWidth: 16
                  }}>{String(p.id).padStart(2, "0")}</span>
                  <span className="flex-1" style={{ fontFamily: "'EB Garamond', serif", fontSize: 14, color: T.text }}>
                    {p.title}
                  </span>
                  {pct > 0 && (
                    <span style={{
                      fontFamily: "'JetBrains Mono', monospace", fontSize: 10,
                      color: pct === 1 ? T.accent : T.textMuted
                    }}>
                      {Math.round(pct * 100)}%
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main content */}
        <main>
          {/* Phase header */}
          <div className="mb-6 pb-6" style={{ borderBottom: `1px solid ${T.rule}` }}>
            <div className="flex items-baseline gap-3 mb-2">
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: T.textMuted, letterSpacing: "0.1em" }}>
                PHASE {String(currentPhase.id).padStart(2, "0")}
              </span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: T.textFaint }}>
                · {currentPhase.time}
              </span>
            </div>
            <h2 className="text-4xl mb-2" style={{ fontFamily: "'Cormorant Garamond', serif", color: T.text, letterSpacing: "0.01em", fontWeight: 400 }}>
              {currentPhase.title}
            </h2>
            <p className="text-lg" style={{ fontFamily: "'EB Garamond', serif", color: T.textMuted, fontStyle: "italic" }}>
              {currentPhase.subtitle}
            </p>
            <p className="mt-3 text-base max-w-3xl" style={{ fontFamily: "'EB Garamond', serif", color: T.text, lineHeight: 1.65 }}>
              {currentPhase.blurb}
            </p>
            <SectionDivider stroke={T.rule} />
          </div>

          {/* Search + filter */}
          <div className="flex items-center gap-3 mb-5 flex-wrap">
            <div className="flex items-center gap-2 px-3 py-2 rounded flex-1 min-w-[200px]"
              style={{ backgroundColor: T.bgSubtle, border: `1px solid ${T.border}` }}>
              <Search size={14} style={{ color: T.textMuted }} />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search modules and concepts..."
                className="flex-1 bg-transparent outline-none text-sm"
                style={{ color: T.text, fontFamily: "'EB Garamond', serif" }} />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X size={14} style={{ color: T.textMuted }} />
                </button>
              )}
            </div>
            <div className="flex gap-1">
              {[
                { value: "all", label: "All" },
                { value: "essential", label: "Essential" },
                { value: "recommended", label: "+ Recommended" },
                { value: "in-progress", label: "In Progress" },
                { value: "completed", label: "Completed" }
              ].map(f => (
                <button key={f.value}
                  onClick={() => setFilter(f.value)}
                  className="px-3 py-1.5 text-xs rounded transition-all"
                  style={{
                    backgroundColor: filter === f.value ? T.text : "transparent",
                    color: filter === f.value ? T.bg : T.textMuted,
                    border: `1px solid ${filter === f.value ? T.text : T.border}`,
                    fontFamily: "'JetBrains Mono', monospace",
                    letterSpacing: "0.05em"
                  }}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Modules */}
          <div>
            {visibleModules.length === 0 ? (
              <div className="text-center py-12" style={{ color: T.textMuted, fontFamily: "'EB Garamond', serif", fontStyle: "italic" }}>
                No modules match the current filter.
              </div>
            ) : (
              visibleModules.map(m => (
                <div id={`m-${m.id}`} key={m.id}>
                  <ModuleCard
                    module={m}
                    phase={currentPhase}
                    theme={theme}
                    progress={progress}
                    profile={profile}
                    expanded={!!expanded[m.id]}
                    onExpand={() => toggleExpand(m.id)}
                    onToggleExercise={toggleExercise}
                    onToggleStatus={toggleStatus}
                  />
                </div>
              ))
            )}
          </div>

          {/* Phase nav footer */}
          <div className="mt-10 flex justify-between items-center">
            <button
              disabled={activePhase === 0}
              onClick={() => setActivePhase(p => Math.max(0, p - 1))}
              className="px-4 py-2 rounded transition-all"
              style={{
                color: activePhase === 0 ? T.textFaint : T.text,
                border: `1px solid ${T.border}`,
                fontFamily: "'EB Garamond', serif",
                cursor: activePhase === 0 ? "not-allowed" : "pointer",
                opacity: activePhase === 0 ? 0.5 : 1
              }}>
              ← Previous Phase
            </button>
            <span style={{ color: T.textMuted, fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>
              {activePhase + 1} / {SYLLABUS.length}
            </span>
            <button
              disabled={activePhase === SYLLABUS.length - 1}
              onClick={() => setActivePhase(p => Math.min(SYLLABUS.length - 1, p + 1))}
              className="px-4 py-2 rounded transition-all"
              style={{
                color: activePhase === SYLLABUS.length - 1 ? T.textFaint : T.text,
                border: `1px solid ${T.border}`,
                fontFamily: "'EB Garamond', serif",
                cursor: activePhase === SYLLABUS.length - 1 ? "not-allowed" : "pointer",
                opacity: activePhase === SYLLABUS.length - 1 ? 0.5 : 1
              }}>
              Next Phase →
            </button>
          </div>

          {/* Footer */}
          <footer className="mt-16 pt-6 text-center" style={{ borderTop: `1px solid ${T.border}` }}>
            <NeuronOrnament size={32} stroke={T.textFaint} />
            <p className="mt-3 text-sm" style={{ color: T.textFaint, fontFamily: "'EB Garamond', serif", fontStyle: "italic" }}>
              Progress saved locally. Reconfigure profile or reset via the header controls.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
