import type { LessonRecord } from '../types';

export const SEED_LESSONS: LessonRecord[] = [
  {
    id: 'seed-java-for-loop',
    title: 'Java Sum & For-Loop Trace',
    language: 'java',
    teachingLanguage: 'bn-en',
    skillLevel: 'beginner',
    lastActiveLine: 3,
    narrationSegmentIndex: 2,
    createdAt: '2026-12-19T14:20:00.000Z',
    updatedAt: '2026-12-20T09:10:00.000Z',
    sourceCode: `class Main {
    public static void main(String[] args) {
        int sum = 0;
        for (int i = 1; i <= 5; i++) {
            sum = sum + i;
            System.out.println("i=" + i + ", sum=" + sum);
        }
        System.out.println("Total: " + sum);
    }
}`,
    analysis: {
      title: 'Java Sum & For-Loop Trace',
      detectedLanguage: 'java',
      summary:
        'এই Java program-টি একটি `for` loop ব্যবহার করে 1 থেকে 5 পর্যন্ত প্রতিটি সংখ্যার যোগফল (running sum) হিসাব করে এবং প্রতিটি ধাপে বর্তমান `i` ও `sum` print করে। শেষে মোট যোগফল `Total: 15` দেখায়।',
      difficulty: 'Beginner',
      keyTakeaways: [
        'Accumulator variable (`sum = 0`) loop-এর বাইরে declare করতে হয় যাতে প্রতিবার reset না হয়।',
        '`for` loop-এর তিনটি অংশ: initialization (`int i = 1`), condition (`i <= 5`), এবং update (`i++`)।',
        '`public static void main(String[] args)` হলো Java program-এর entry point।',
      ],
      logicBreakdown: {
        overview:
          'Program-টি প্রথমে একটি `sum` box তৈরি করে 0 রাখে। এরপর একটি counter `i` দিয়ে 1 থেকে 5 পর্যন্ত একে একে যোগ করে এবং শেষে total output দেখায়।',
        interactions:
          'Line 3-এর `sum` variable loop-এর ভিতরে (Line 5) বারবার read এবং update হয়। Loop-এর শর্ত `i <= 5` false হলে (যখন `i = 6`), execution সরাসরি Line 8-এ চলে যায়।',
        components: [
          {
            category: 'Class & Entry Point',
            name: 'Main.main()',
            lines: [1, 2],
            summary: 'JVM এখান থেকেই program চালানো শুরু করে।',
          },
          {
            category: 'Variable & Data Type',
            name: 'sum (int)',
            lines: [3],
            summary: 'মোট যোগফল ধরে রাখার জন্য integer accumulator।',
          },
          {
            category: 'Loop',
            name: 'for (i = 1..5)',
            lines: [4, 5, 6, 7],
            summary: '5 বার ঘুরে প্রতিটি সংখ্যা `sum`-এ যোগ করে এবং trace print করে।',
          },
          {
            category: 'Output',
            name: 'System.out.println',
            lines: [6, 8],
            summary: 'প্রতি iteration-এর অগ্রগতি ও চূড়ান্ত ফলাফল console-এ দেখায়।',
          },
        ],
        pseudocode: `START
  SET sum = 0
  FOR i FROM 1 TO 5 DO
    sum = sum + i
    PRINT "i=" + i + ", sum=" + sum
  END FOR
  PRINT "Total: " + sum
END`,
      },
      lineExplanations: [
        {
          lineNumber: 1,
          code: 'class Main {',
          concept: 'Class Declaration',
          what: '`Main` নামে একটি Java class তৈরি করছে।',
          why: 'Java-তে সব executable code অবশ্যই একটি class-এর ভিতরে থাকতে হয়।',
          how: '`class` keyword-এর পর নাম দিয়ে `{` দিয়ে class block শুরু করা হয়েছে।',
          syntaxBreakdown: [
            { token: 'class', role: 'Keyword', explanation: 'নতুন class define করার নির্দেশ।' },
            { token: 'Main', role: 'Identifier', explanation: 'Class-এর নাম (সাধারণত Capital letter দিয়ে শুরু)।' },
            { token: '{', role: 'Opening Brace', explanation: 'Class body শুরু করছে।' },
          ],
          analogy: 'একটি খাতার মলাট বা folder যার ভিতরে program-এর সব নিয়ম লেখা থাকবে।',
          commonMistakes: ['File নাম `Main.java` না দিয়ে `public class Main` লেখা।', 'Matching closing brace `}` ভুলে যাওয়া।'],
          relatedConcepts: ['OOP', 'Encapsulation', 'File Structure'],
          narrationScript: 'লাইন এক: class Main. Java-তে প্রতিটি program-কে একটি class-এর ভিতরে রাখতে হয়। এটিকে একটি folder-এর মতো ভাবতে পারেন, যেখানে আমাদের পুরো code থাকবে।',
          isStructural: true,
        },
        {
          lineNumber: 2,
          code: '    public static void main(String[] args) {',
          concept: 'Main Method (Entry Point)',
          what: 'Java program-এর শুরু হওয়ার মূল method define করছে।',
          why: 'JVM (Java Virtual Machine) program চালু করলে সবার আগে এই method-টি খুঁজে execute করে।',
          how: '`static` হওয়ায় object তৈরি না করেই JVM এটি call করতে পারে, এবং `void` মানে এটি কোনো value return করে না।',
          syntaxBreakdown: [
            { token: 'public', role: 'Access Modifier', explanation: 'যেকোনো জায়গা থেকে JVM এটি access করতে পারবে।' },
            { token: 'static', role: 'Modifier', explanation: 'Class-এর object ছাড়াই method চালানো যায়।' },
            { token: 'void', role: 'Return Type', explanation: 'Method-টি কোনো মান return করবে না।' },
            { token: 'main', role: 'Method Name', explanation: 'নির্ধারিত entry-point নাম।' },
            { token: 'String[] args', role: 'Parameter', explanation: 'Command-line arguments নেওয়ার array।' },
          ],
          analogy: 'একটি বাড়ির মূল প্রবেশদ্বার—ভিতরে ঢুকতে হলে সবাইকে এখান থেকেই শুরু করতে হয়।',
          commonMistakes: ['`static` keyword বাদ দেওয়া।', '`String` এর `S` ছোট হাতের লেখা (`string`)।'],
          relatedConcepts: ['JVM', 'Static Methods', 'Arrays'],
          narrationScript: 'লাইন দুই: public static void main. এটি আমাদের program-এর main দরজা। Java রান করলে সবার আগে এই line থেকেই কাজ শুরু হয়। static দেওয়া হয়েছে যাতে আলাদা object না বানিয়েই সরাসরি method-টি চালু করা যায়।',
        },
        {
          lineNumber: 3,
          code: '        int sum = 0;',
          concept: 'Integer Variable Initialization',
          what: '`sum` নামে একটি integer variable তৈরি করে তার মান 0 সেট করছে।',
          why: 'Loop-এর মধ্যে 1 থেকে 5 পর্যন্ত প্রতিটি সংখ্যা জমা রাখার জন্য একটি শুরু মান দরকার।',
          how: 'Memory-তে 4 byte integer জায়গা নিয়ে সেখানে `0` store করে।',
          syntaxBreakdown: [
            { token: 'int', role: 'Data Type', explanation: 'পূর্ণসংখ্যা (integer) store করবে।' },
            { token: 'sum', role: 'Variable Identifier', explanation: 'Variable-এর নাম।' },
            { token: '=', role: 'Assignment Operator', explanation: 'ডানদিকের মান বামদিকের variable-এ রাখে।' },
            { token: '0', role: 'Integer Literal', explanation: 'প্রাথমিক মান শূন্য।' },
            { token: ';', role: 'Terminator', explanation: 'Java statement শেষ করছে।' },
          ],
          analogy: 'একটি খালি piggy bank যার গায়ে `sum` লেখা আছে এবং শুরুতে 0 টাকা রাখা আছে।',
          commonMistakes: ['`sum`-কে `for` loop-এর ভিতরে declare করলে প্রতিবার 0 হয়ে যাবে।', 'Semicolon `;` ভুলে যাওয়া।'],
          relatedConcepts: ['Data Types', 'Memory Allocation', 'Accumulator Pattern'],
          narrationScript: 'লাইন তিন: int sum সমান শূন্য. এখানে আমরা একটি storage box তৈরি করছি যার নাম sum, এবং শুরুতে তাতে zero রাখছি। এটি একটি খালি piggy bank-এর মতো, যেখানে আমরা একে একে সংখ্যা জমা করবো।',
        },
        {
          lineNumber: 4,
          code: '        for (int i = 1; i <= 5; i++) {',
          concept: 'For Loop Header',
          what: '1 থেকে 5 পর্যন্ত 5 বার পুনরাবৃত্তি (iteration) চালাবে।',
          why: 'একই যোগ ও print কাজ 5 বার আলাদা করে না লিখে ছোট ও পরিষ্কারভাবে করার জন্য।',
          how: 'শুরুতে `i = 1` হয়। প্রতি ধাপে `i <= 5` যাচাই করে, true হলে body চলে, তারপর `i++` দিয়ে `i` 1 বাড়ে।',
          syntaxBreakdown: [
            { token: 'for', role: 'Keyword', explanation: 'Loop শুরু করে।' },
            { token: 'int i = 1', role: 'Initialization', explanation: 'Counter শুরু হচ্ছে 1 থেকে।' },
            { token: 'i <= 5', role: 'Condition', explanation: '`i` 5 বা তার কম থাকলে loop চলবে।' },
            { token: 'i++', role: 'Increment', explanation: 'প্রতি iteration শেষে `i` 1 বাড়বে।' },
          ],
          analogy: 'একটি খেলার 5টি round—counter বলে দেয় এখন কততম round চলছে এবং কখন থামতে হবে।',
          commonMistakes: ['`i <= 5` এর বদলে `i < 5` লিখলে 5 বাদ পড়ে যাবে (off-by-one error)।', '`for(...)` এর ঠিক পরে `;` দিয়ে দিলে loop body খালি থাকে।'],
          relatedConcepts: ['Control Flow', 'Iteration', 'Relational Operators'],
          narrationScript: 'লাইন চার: for loop। শুরুতে i এর মান 1। যতক্ষণ i পাঁচের সমান বা ছোট থাকবে, ততক্ষণ loop-এর ভিতরের code চলবে। প্রতিবার কাজ শেষে i এক করে বাড়বে।',
        },
        {
          lineNumber: 5,
          code: '            sum = sum + i;',
          concept: 'Accumulator Update',
          what: 'বর্তমান `sum`-এর সাথে `i` যোগ করে নতুন মান আবার `sum`-এ রাখছে।',
          why: 'আগের সব সংখ্যার মোট যোগফল ধাপে ধাপে বড় করার জন্য।',
          how: 'প্রথমে ডানদিকের `sum + i` হিসাব হয়, তারপর ফলাফল বামদিকের `sum`-এ overwrite হয়।',
          syntaxBreakdown: [
            { token: 'sum', role: 'Target Variable', explanation: 'যেখানে নতুন যোগফল জমা হবে।' },
            { token: '=', role: 'Assignment Operator', explanation: 'নতুন মান store করে।' },
            { token: 'sum + i', role: 'Arithmetic Expression', explanation: 'আগের যোগফলের সাথে বর্তমান counter যোগ করে।' },
          ],
          analogy: 'প্রতিদিন piggy bank-এ আগের টাকার সাথে নতুন 1, 2, 3 টাকা যোগ করে নতুন হিসাব লেখা।',
          commonMistakes: ['`sum = i;` লিখে ফেললে আগের যোগফল হারিয়ে যাবে।'],
          relatedConcepts: ['Compound Assignment (`sum += i`)', 'Expressions'],
          narrationScript: 'লাইন পাঁচ: sum সমান sum plus i. মনে রাখবেন, ডানদিকের অংশ আগে হিসাব হয়। আগের sum-এর সাথে বর্তমান i যোগ হয়ে নতুন মান আবার sum box-এ জমা হয়।',
        },
        {
          lineNumber: 6,
          code: '            System.out.println("i=" + i + ", sum=" + sum);',
          concept: 'Formatted Console Output',
          what: 'প্রতিটি iteration-এ `i` এবং `sum`-এর বর্তমান মান console-এ print করছে।',
          why: 'Program-টি ধাপে ধাপে কীভাবে মান বদলাচ্ছে তা চোখে দেখার জন্য।',
          how: 'String concatenation (`+`) দিয়ে সংখ্যাগুলোকে text-এর সাথে জোড়া লাগিয়ে নতুন লাইনে দেখায়।',
          syntaxBreakdown: [
            { token: 'System.out.println', role: 'Output Method', explanation: 'Console-এ লিখে newline দেয়।' },
            { token: '+', role: 'Concatenation', explanation: 'String-এর সাথে number জোড়া লাগায়।' },
          ],
          analogy: 'কাজ করার সময় প্রতিটি ধাপের ফলাফল একটা notebook-এ লিখে রাখা।',
          commonMistakes: ['Double quote `"..."` বন্ধ করতে ভুলে যাওয়া।'],
          relatedConcepts: ['String Concatenation', 'Standard Output'],
          narrationScript: 'লাইন ছয়: System dot out dot println. এটি প্রতিটি ধাপে i এবং sum-এর বর্তমান মান screen-এ দেখায়, যাতে আমরা যোগফলের পরিবর্তন সহজেই দেখতে পারি।',
        },
        {
          lineNumber: 7,
          code: '        }',
          concept: 'Loop Block End',
          what: '`for` loop-এর body এখানে শেষ হচ্ছে।',
          why: 'কোন statement-গুলো বারবার চলবে তার সীমানা নির্ধারণ করে।',
          how: 'এই line-এ পৌঁছালে execution আবার Line 4-এর `i++` ও condition check-এ ফিরে যায়।',
          syntaxBreakdown: [{ token: '}', role: 'Closing Brace', explanation: 'Loop body বন্ধ করছে।' }],
          analogy: 'একটি round শেষ হওয়ার বাঁশি, যা পরের round-এ ফিরে যেতে বলে।',
          commonMistakes: ['Closing brace ভুল জায়গায় দিলে total line-ও loop-এর ভিতরে পড়ে যায়।'],
          relatedConcepts: ['Scope', 'Code Blocks'],
          narrationScript: 'লাইন সাত: closing brace। এটি for loop-এর সীমানা শেষ করছে। এখানে এলেই Java আবার লাইন চারে ফিরে যায় এবং i এক বাড়িয়ে পরের ধাপ পরীক্ষা করে।',
          isStructural: true,
        },
        {
          lineNumber: 8,
          code: '        System.out.println("Total: " + sum);',
          concept: 'Final Result Output',
          what: 'Loop শেষ হওয়ার পর চূড়ান্ত যোগফল (`Total: 15`) print করছে।',
          why: 'ব্যবহারকারীকে পুরো program-এর সারাংশ ফলাফল দেখানোর জন্য।',
          how: 'যেহেতু এটি loop-এর বাইরে, তাই এটি কেবল একবারই execute হয়।',
          syntaxBreakdown: [
            { token: '"Total: "', role: 'String Literal', explanation: 'Fixed text label।' },
            { token: 'sum', role: 'Variable', explanation: 'চূড়ান্ত মান 15।' },
          ],
          analogy: 'সব round শেষে scoreboard-এ চূড়ান্ত মোট পয়েন্ট ঘোষণা করা।',
          commonMistakes: ['এটিকে ভুলবশত loop-এর ভিতরে লিখে 5 বার print করে ফেলা।'],
          relatedConcepts: ['Execution Order', 'Variable Scope'],
          narrationScript: 'লাইন আট: loop শেষ হওয়ার পর আমরা একবারই Total print করছি। শেষে sum-এর মান পনেরো হওয়ায় output আসবে Total: 15।',
        },
        {
          lineNumber: 9,
          code: '    }',
          concept: 'Main Method End',
          what: '`main` method-এর শেষ সীমানা।',
          why: 'Entry point method বন্ধ করে program execution সম্পন্ন করে।',
          how: 'Execution এখানে পৌঁছালে program স্বাভাবিকভাবে terminate হয়।',
          syntaxBreakdown: [{ token: '}', role: 'Closing Brace', explanation: 'Method body বন্ধ করছে।' }],
          analogy: 'কাজ শেষে দরজা বন্ধ করে বের হয়ে যাওয়া।',
          commonMistakes: ['একটি brace কম বা বেশি থাকা।'],
          relatedConcepts: ['Block Structure'],
          narrationScript: 'লাইন নয়: এটি main method শেষ করছে।',
          isStructural: true,
        },
        {
          lineNumber: 10,
          code: '}',
          concept: 'Class Block End',
          what: '`Main` class বন্ধ করছে।',
          why: 'Line 1-এ খোলা class block-এর জোড়া পূরণ করে।',
          how: 'Compiler নিশ্চিত করে সব খোলা brace বন্ধ হয়েছে।',
          syntaxBreakdown: [{ token: '}', role: 'Closing Brace', explanation: 'Class body বন্ধ করছে।' }],
          analogy: 'খাতার শেষ মলাট বন্ধ করা।',
          commonMistakes: ['Syntax error: reached end of file while parsing।'],
          relatedConcepts: ['Syntax Balance'],
          narrationScript: 'লাইন দশ: Main class এখানেই শেষ।',
          isStructural: true,
        },
      ],
      executionTrace: {
        traceType: 'simulated',
        disclaimer:
          'Simulated Execution Trace — AI-derived dry run for learning purposes, not live JVM compiler output.',
        expectedOutput: `i=1, sum=1\ni=2, sum=3\ni=3, sum=6\ni=4, sum=10\ni=5, sum=15\nTotal: 15`,
        loopTable: [
          { iteration: 1, variableSummary: 'i = 1, sum = 1', condition: '1 <= 5 → True', output: 'i=1, sum=1' },
          { iteration: 2, variableSummary: 'i = 2, sum = 3', condition: '2 <= 5 → True', output: 'i=2, sum=3' },
          { iteration: 3, variableSummary: 'i = 3, sum = 6', condition: '3 <= 5 → True', output: 'i=3, sum=6' },
          { iteration: 4, variableSummary: 'i = 4, sum = 10', condition: '4 <= 5 → True', output: 'i=4, sum=10' },
          { iteration: 5, variableSummary: 'i = 5, sum = 15', condition: '5 <= 5 → True', output: 'i=5, sum=15' },
          { iteration: 6, variableSummary: 'i = 6, sum = 15', condition: '6 <= 5 → False', output: 'Stop loop' },
        ],
        steps: [
          {
            step: 1,
            lineNumber: 3,
            action: 'Initialize variable sum to 0',
            conditionLabel: 'Setup',
            conditionResult: 'N/A',
            callStack: ['Main.main()'],
            variables: [{ name: 'sum', type: 'int', value: '0', changed: true }],
            output: '',
          },
          {
            step: 2,
            lineNumber: 4,
            action: 'Loop start: i = 1, check 1 <= 5 (True)',
            conditionLabel: 'i <= 5',
            conditionResult: 'True',
            iteration: 1,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '0', changed: false },
              { name: 'i', type: 'int', value: '1', changed: true },
            ],
            output: '',
          },
          {
            step: 3,
            lineNumber: 5,
            action: 'Update sum = 0 + 1 = 1',
            conditionResult: 'N/A',
            iteration: 1,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '1', changed: true },
              { name: 'i', type: 'int', value: '1', changed: false },
            ],
            output: '',
          },
          {
            step: 4,
            lineNumber: 6,
            action: 'Print iteration 1 state',
            conditionResult: 'N/A',
            iteration: 1,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '1', changed: false },
              { name: 'i', type: 'int', value: '1', changed: false },
            ],
            output: 'i=1, sum=1',
          },
          {
            step: 5,
            lineNumber: 4,
            action: 'Increment i = 2, check 2 <= 5 (True)',
            conditionLabel: 'i <= 5',
            conditionResult: 'True',
            iteration: 2,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '1', changed: false },
              { name: 'i', type: 'int', value: '2', changed: true },
            ],
            output: 'i=1, sum=1',
          },
          {
            step: 6,
            lineNumber: 5,
            action: 'Update sum = 1 + 2 = 3',
            conditionResult: 'N/A',
            iteration: 2,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '3', changed: true },
              { name: 'i', type: 'int', value: '2', changed: false },
            ],
            output: 'i=1, sum=1\ni=2, sum=3',
          },
          {
            step: 7,
            lineNumber: 5,
            action: 'Iteration 3: i = 3, sum = 3 + 3 = 6',
            conditionLabel: 'i <= 5',
            conditionResult: 'True',
            iteration: 3,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '6', changed: true },
              { name: 'i', type: 'int', value: '3', changed: true },
            ],
            output: 'i=1, sum=1\ni=2, sum=3\ni=3, sum=6',
          },
          {
            step: 8,
            lineNumber: 5,
            action: 'Iteration 4: i = 4, sum = 6 + 4 = 10',
            conditionLabel: 'i <= 5',
            conditionResult: 'True',
            iteration: 4,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '10', changed: true },
              { name: 'i', type: 'int', value: '4', changed: true },
            ],
            output: 'i=1, sum=1\ni=2, sum=3\ni=3, sum=6\ni=4, sum=10',
          },
          {
            step: 9,
            lineNumber: 5,
            action: 'Iteration 5: i = 5, sum = 10 + 5 = 15',
            conditionLabel: 'i <= 5',
            conditionResult: 'True',
            iteration: 5,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '15', changed: true },
              { name: 'i', type: 'int', value: '5', changed: true },
            ],
            output: 'i=1, sum=1\ni=2, sum=3\ni=3, sum=6\ni=4, sum=10\ni=5, sum=15',
          },
          {
            step: 10,
            lineNumber: 4,
            action: 'Increment i = 6, check 6 <= 5 (False) — exit loop',
            conditionLabel: 'i <= 5',
            conditionResult: 'False',
            iteration: 6,
            callStack: ['Main.main()'],
            variables: [
              { name: 'sum', type: 'int', value: '15', changed: false },
              { name: 'i', type: 'int', value: '6', changed: true },
            ],
            output: 'i=1, sum=1\ni=2, sum=3\ni=3, sum=6\ni=4, sum=10\ni=5, sum=15',
          },
          {
            step: 11,
            lineNumber: 8,
            action: 'Print final sum: Total: 15',
            conditionResult: 'N/A',
            callStack: ['Main.main()'],
            variables: [{ name: 'sum', type: 'int', value: '15', changed: false }],
            output: 'i=1, sum=1\ni=2, sum=3\ni=3, sum=6\ni=4, sum=10\ni=5, sum=15\nTotal: 15',
          },
        ],
      },
      bugs: [
        {
          lineNumber: 4,
          severity: 'edge-case',
          category: 'edge-case',
          title: 'Hardcoded upper limit (5)',
          rootCause: 'Loop-এর সীমা সরাসরি `5` লেখা হয়েছে, তাই অন্য `n` মানের জন্য code edit করতে হবে।',
          whyItHappens: 'Beginner example-এ simplicity-এর জন্য literal সংখ্যা ব্যবহার করা হয়।',
          correctedLine: 'int n = 5;\nfor (int i = 1; i <= n; i++) {',
          whyCorrectionWorks: 'আলাদা `n` variable ব্যবহার করলে ভবিষ্যতে input বা constant পরিবর্তন করা সহজ হয়।',
        },
        {
          lineNumber: 5,
          severity: 'warning',
          category: 'beginner-mistake',
          title: 'Integer overflow for very large n',
          rootCause: '`int` type সর্বোচ্চ ~2.1 billion পর্যন্ত ধরতে পারে।',
          whyItHappens: '`n` খুব বড় হলে যোগফল `int` সীমা ছাড়িয়ে negative হয়ে যেতে পারে।',
          correctedLine: 'long sum = 0;',
          whyCorrectionWorks: '`long` 64-bit integer হওয়ায় অনেক বড় যোগফল নিরাপদে ধরে রাখতে পারে।',
        },
      ],
      improvements: {
        beginner: {
          title: 'Beginner-friendly (with n variable)',
          readabilityNote: 'প্রতিটি ধাপ স্পষ্ট এবং `n` পরিবর্তন করে যেকোনো সীমার যোগফল পাওয়া যায়।',
          performanceNote: 'O(n) সময় লাগে—ছোট ও মাঝারি মানের জন্য যথেষ্ট দ্রুত।',
          complexity: 'Time O(n) · Space O(1)',
          code: `class Main {
    public static void main(String[] args) {
        int n = 5;
        int sum = 0;
        for (int i = 1; i <= n; i++) {
            sum = sum + i;
            System.out.println("i=" + i + ", sum=" + sum);
        }
        System.out.println("Total: " + sum);
    }
}`,
        },
        clean: {
          title: 'Clean & Readable (compound operator)',
          readabilityNote: '`sum += i` ও `printf` ব্যবহারে code আরও সংক্ষিপ্ত ও idiomatic।',
          performanceNote: 'Execution speed একই O(n)।',
          complexity: 'Time O(n) · Space O(1)',
          code: `class Main {
    public static void main(String[] args) {
        int n = 5;
        long sum = 0;
        for (int i = 1; i <= n; i++) {
            sum += i;
            System.out.printf("i=%d, sum=%d%n", i, sum);
        }
        System.out.printf("Total: %d%n", sum);
    }
}`,
        },
        optimized: {
          title: 'Optimized (Gauss Formula)',
          readabilityNote: 'কোনো loop নেই—সরাসরি গাণিতিক সূত্র `n * (n + 1) / 2`।',
          performanceNote: '`n = 1,000,000` হলেও মাত্র একটি calculation-এ উত্তর দেয় (O(1))।',
          complexity: 'Time O(1) · Space O(1)',
          code: `class Main {
    public static void main(String[] args) {
        long n = 5;
        long sum = n * (n + 1) / 2;
        System.out.println("Total: " + sum);
    }
}`,
        },
      },
      mermaidFlowchart: `flowchart TD
  Start([Start Main.main]) --> Init[sum = 0, i = 1]
  Init --> Cond{i <= 5?}
  Cond -->|True| Add[sum = sum + i]
  Add --> PrintStep[Print i and sum]
  PrintStep --> Inc[i = i + 1]
  Inc --> Cond
  Cond -->|False| PrintTotal[Print Total: sum]
  PrintTotal --> End([End Program])`,
      suggestedQuestions: [
        'Why do we use `static` in the main method?',
        'What happens if I declare `int sum = 0` inside the loop?',
        'How does `i++` stop the loop?',
        'Can I write this using a `while` loop instead?',
      ],
      modelUsed: 'seed-demo',
    },
    chatMessages: [
      {
        id: 'seed-msg-1',
        role: 'assistant',
        content:
          'স্বাগতম! আমি এই Java program-টির প্রতিটি লাইন বিশ্লেষণ করেছি। যেকোনো লাইনে click করুন, তারপর প্রশ্ন করুন বা নিচের **Voice** বাটনে চাপ দিয়ে শুনে শিখুন।',
        interactionType: 'text',
        followUpSuggestions: [
          'Why is `sum` initialized outside the loop?',
          'Explain Line 4 with a real-life example',
        ],
        createdAt: '2026-12-20T09:10:00.000Z',
      },
    ],
  },
  {
    id: 'seed-js-filter-sum',
    title: 'JavaScript Even Sum (Runnable)',
    language: 'javascript',
    teachingLanguage: 'en',
    skillLevel: 'beginner',
    lastActiveLine: 4,
    narrationSegmentIndex: 3,
    createdAt: '2026-12-18T11:00:00.000Z',
    updatedAt: '2026-12-19T18:30:00.000Z',
    sourceCode: `function sumEvenNumbers(numbers) {
  let total = 0;
  for (const num of numbers) {
    if (num % 2 === 0) {
      total += num;
    }
  }
  return total;
}

const sample = [1, 2, 3, 4, 5, 6];
console.log("Even sum:", sumEvenNumbers(sample));`,
    analysis: {
      title: 'JavaScript Even Sum (Runnable)',
      detectedLanguage: 'javascript',
      summary:
        'This JavaScript program defines a reusable function `sumEvenNumbers` that scans an array, checks which numbers are evenly divisible by 2 using the modulo operator (`%`), and returns their sum (`12`). You can also run this live inside the Sandbox Playground tab.',
      difficulty: 'Beginner',
      keyTakeaways: [
        'Use `for...of` to iterate directly over array values cleanly.',
        'The modulo operator `num % 2 === 0` tests whether a number is even.',
        'Functions encapsulate reusable logic and communicate results via `return`.',
      ],
      logicBreakdown: {
        overview:
          'Starts with a sample array `[1..6]`, passes it to `sumEvenNumbers`, filters even values using `% 2 === 0`, accumulates them in `total`, and logs the returned result.',
        interactions:
          '`sumEvenNumbers` receives `sample` as parameter `numbers`. Line 4 conditionally guards Line 5 so odd numbers are skipped while even numbers (`2, 4, 6`) add to `total`.',
        components: [
          { category: 'Function', name: 'sumEvenNumbers(numbers)', lines: [1, 8, 9], summary: 'Encapsulates the even-sum calculation and returns the final total.' },
          { category: 'Loop', name: 'for (const num of numbers)', lines: [3, 7], summary: 'Visits each element of the array sequentially.' },
          { category: 'Condition', name: 'num % 2 === 0', lines: [4, 6], summary: 'Selects only even integers.' },
          { category: 'Input/Output', name: 'sample & console.log', lines: [11, 12], summary: 'Supplies test data and prints the returned value.' },
        ],
        pseudocode: `FUNCTION sumEvenNumbers(numbers)
  total = 0
  FOR EACH num IN numbers
    IF num MOD 2 == 0 THEN
      total = total + num
    END IF
  END FOR
  RETURN total
END FUNCTION

PRINT "Even sum:", sumEvenNumbers([1, 2, 3, 4, 5, 6])`,
      },
      lineExplanations: [
        {
          lineNumber: 1,
          code: 'function sumEvenNumbers(numbers) {',
          concept: 'Function Declaration',
          what: 'Defines a reusable function named `sumEvenNumbers` accepting an array parameter.',
          why: 'Makes the even-summing logic easy to call with different arrays.',
          how: 'Registers the function name in scope and prepares `numbers` for the body.',
          syntaxBreakdown: [
            { token: 'function', role: 'Keyword', explanation: 'Declares a named function.' },
            { token: 'sumEvenNumbers', role: 'Identifier', explanation: 'Descriptive camelCase name.' },
            { token: '(numbers)', role: 'Parameter', explanation: 'Input array received from caller.' },
          ],
          analogy: 'A kitchen blender labeled "Sum Evens" that waits for you to pour in a list of numbers.',
          commonMistakes: ['Forgetting to pass an array when calling the function.'],
          relatedConcepts: ['Functions', 'Parameters', 'Modularity'],
          narrationScript: 'Line 1 defines a reusable function named sumEvenNumbers. It accepts an array called numbers as its input.',
        },
        {
          lineNumber: 2,
          code: '  let total = 0;',
          concept: 'Mutable Accumulator',
          what: 'Creates a block-scoped variable `total` initialized to `0`.',
          why: 'Needs to change over time as even numbers are added.',
          how: 'Uses `let` instead of `const` because the value is reassigned inside the loop.',
          syntaxBreakdown: [
            { token: 'let', role: 'Keyword', explanation: 'Declares a reassignable variable.' },
            { token: 'total', role: 'Identifier', explanation: 'Stores the running sum.' },
            { token: '0', role: 'Number Literal', explanation: 'Starting sum value.' },
          ],
          analogy: 'An empty counter tally starting at zero.',
          commonMistakes: ['Using `const total = 0` and then hitting a TypeError on `total += num`.'],
          relatedConcepts: ['let vs const', 'Accumulator Pattern'],
          narrationScript: 'Line 2 creates let total equals zero. We use let because total will change every time we find an even number.',
        },
        {
          lineNumber: 3,
          code: '  for (const num of numbers) {',
          concept: 'For-Of Loop',
          what: 'Loops through each element in `numbers`, one at a time.',
          why: 'Avoids manual index math when we only need the values.',
          how: 'Creates a fresh read-only `num` binding on every iteration.',
          syntaxBreakdown: [
            { token: 'for ... of', role: 'Loop Syntax', explanation: 'Iterates over iterable values.' },
            { token: 'const num', role: 'Loop Variable', explanation: 'Current element inside this pass.' },
          ],
          analogy: 'Picking apples out of a basket one by one to inspect each one.',
          commonMistakes: ['Using `for...in` instead of `for...of`, which yields string indices rather than values.'],
          relatedConcepts: ['Iterables', 'Arrays'],
          narrationScript: 'Line 3 uses a for-of loop to inspect each number in the array one by one without needing an index variable.',
        },
        {
          lineNumber: 4,
          code: '    if (num % 2 === 0) {',
          concept: 'Evenness Condition (Modulo)',
          what: 'Checks whether the remainder after dividing `num` by 2 is strictly 0.',
          why: 'Only even numbers should be added to `total`.',
          how: '`%` computes the division remainder; `===` checks strict equality without type coercion.',
          syntaxBreakdown: [
            { token: 'if', role: 'Keyword', explanation: 'Starts a conditional branch.' },
            { token: '%', role: 'Modulo Operator', explanation: 'Remainder after integer division.' },
            { token: '===', role: 'Strict Equality', explanation: 'Compares both value and type.' },
          ],
          analogy: 'Pairing socks into groups of two—if none are left over, the count is even.',
          commonMistakes: ['Using `=` (assignment) instead of `===` (comparison).'],
          relatedConcepts: ['Conditional Logic', 'Strict Equality'],
          narrationScript: 'Line 4 checks if num modulo 2 strictly equals zero. That simply asks: if we divide by two, is there any remainder?',
        },
        {
          lineNumber: 5,
          code: '      total += num;',
          concept: 'Compound Addition',
          what: 'Adds `num` into `total` when the number is even.',
          why: 'Updates the running sum only on matching iterations.',
          how: 'Shorthand for `total = total + num`.',
          syntaxBreakdown: [
            { token: '+=', role: 'Compound Operator', explanation: 'Adds right-hand operand and reassigns.' },
          ],
          analogy: 'Dropping only the even-numbered coins into your jar.',
          commonMistakes: ['Putting `total += num` outside the `if` block so all numbers get summed.'],
          relatedConcepts: ['Assignment Operators'],
          narrationScript: 'Line 5 runs only when the number is even, adding it directly into total.',
        },
        {
          lineNumber: 8,
          code: '  return total;',
          concept: 'Return Statement',
          what: 'Sends the computed `total` back to whoever called the function.',
          why: 'Without `return`, JavaScript functions return `undefined`.',
          how: 'Immediately exits `sumEvenNumbers` with the value `12`.',
          syntaxBreakdown: [{ token: 'return', role: 'Keyword', explanation: 'Outputs a value and exits the function.' }],
          analogy: 'Handing back the final receipt after adding up the bill.',
          commonMistakes: ['Logging inside the function and forgetting to return the value.'],
          relatedConcepts: ['Return Values', 'Pure Functions'],
          narrationScript: 'Line 8 returns total back to the caller. If we forgot return, the caller would receive undefined.',
        },
        {
          lineNumber: 11,
          code: 'const sample = [1, 2, 3, 4, 5, 6];',
          concept: 'Array Literal',
          what: 'Creates a constant array holding six sample integers.',
          why: 'Provides concrete test input for `sumEvenNumbers`.',
          how: 'Stores a reference to the array in `sample`.',
          syntaxBreakdown: [{ token: '[1, 2, 3, 4, 5, 6]', role: 'Array Literal', explanation: 'Ordered list of 6 elements.' }],
          analogy: 'A tray with six numbered cards ready for testing.',
          commonMistakes: ['Confusing 0-based indices with 1-based positions.'],
          relatedConcepts: ['Arrays', 'Data Structures'],
          narrationScript: 'Line 11 creates a sample array containing the numbers 1 through 6.',
        },
        {
          lineNumber: 12,
          code: 'console.log("Even sum:", sumEvenNumbers(sample));',
          concept: 'Function Call & Output',
          what: 'Calls `sumEvenNumbers(sample)` and prints the label plus returned value `12`.',
          why: 'Displays the program result to the developer console.',
          how: 'Evaluates the inner call first, then logs both arguments.',
          syntaxBreakdown: [
            { token: 'console.log', role: 'Output Function', explanation: 'Prints values to standard output.' },
            { token: 'sumEvenNumbers(sample)', role: 'Invocation', explanation: 'Executes the function with `sample`.' },
          ],
          analogy: 'Pressing "Calculate" and reading the display screen.',
          commonMistakes: ['Writing `sumEvenNumbers` without parentheses, which prints the function itself.'],
          relatedConcepts: ['Function Invocation', 'Debugging'],
          narrationScript: 'Line 12 calls sumEvenNumbers with sample, receives 12, and prints Even sum: 12.',
        },
      ],
      executionTrace: {
        traceType: 'simulated',
        disclaimer:
          'Simulated Execution Trace — AI-derived dry run. Switch to the Playground tab to run this JavaScript code live in an isolated browser sandbox.',
        expectedOutput: 'Even sum: 12',
        loopTable: [
          { iteration: 1, variableSummary: 'num = 1, total = 0', condition: '1 % 2 === 0 → False', output: 'skip' },
          { iteration: 2, variableSummary: 'num = 2, total = 2', condition: '2 % 2 === 0 → True', output: 'total → 2' },
          { iteration: 3, variableSummary: 'num = 3, total = 2', condition: '3 % 2 === 0 → False', output: 'skip' },
          { iteration: 4, variableSummary: 'num = 4, total = 6', condition: '4 % 2 === 0 → True', output: 'total → 6' },
          { iteration: 5, variableSummary: 'num = 5, total = 6', condition: '5 % 2 === 0 → False', output: 'skip' },
          { iteration: 6, variableSummary: 'num = 6, total = 12', condition: '6 % 2 === 0 → True', output: 'total → 12' },
        ],
        steps: [
          { step: 1, lineNumber: 11, action: 'Create sample array [1, 2, 3, 4, 5, 6]', conditionResult: 'N/A', callStack: ['<global>'], variables: [{ name: 'sample', type: 'number[]', value: '[1,2,3,4,5,6]', changed: true }], output: '' },
          { step: 2, lineNumber: 2, action: 'Enter sumEvenNumbers, initialize total = 0', conditionResult: 'N/A', callStack: ['<global>', 'sumEvenNumbers'], variables: [{ name: 'total', type: 'number', value: '0', changed: true }], output: '' },
          { step: 3, lineNumber: 4, action: 'num = 1 → 1 % 2 === 0 is False (skip)', conditionLabel: 'num % 2 === 0', conditionResult: 'False', iteration: 1, callStack: ['<global>', 'sumEvenNumbers'], variables: [{ name: 'num', type: 'number', value: '1', changed: true }, { name: 'total', type: 'number', value: '0', changed: false }], output: '' },
          { step: 4, lineNumber: 5, action: 'num = 2 → even! total = 0 + 2 = 2', conditionLabel: 'num % 2 === 0', conditionResult: 'True', iteration: 2, callStack: ['<global>', 'sumEvenNumbers'], variables: [{ name: 'num', type: 'number', value: '2', changed: true }, { name: 'total', type: 'number', value: '2', changed: true }], output: '' },
          { step: 5, lineNumber: 4, action: 'num = 3 → odd (skip)', conditionLabel: 'num % 2 === 0', conditionResult: 'False', iteration: 3, callStack: ['<global>', 'sumEvenNumbers'], variables: [{ name: 'num', type: 'number', value: '3', changed: true }, { name: 'total', type: 'number', value: '2', changed: false }], output: '' },
          { step: 6, lineNumber: 5, action: 'num = 4 → even! total = 2 + 4 = 6', conditionLabel: 'num % 2 === 0', conditionResult: 'True', iteration: 4, callStack: ['<global>', 'sumEvenNumbers'], variables: [{ name: 'num', type: 'number', value: '4', changed: true }, { name: 'total', type: 'number', value: '6', changed: true }], output: '' },
          { step: 7, lineNumber: 4, action: 'num = 5 → odd (skip)', conditionLabel: 'num % 2 === 0', conditionResult: 'False', iteration: 5, callStack: ['<global>', 'sumEvenNumbers'], variables: [{ name: 'num', type: 'number', value: '5', changed: true }, { name: 'total', type: 'number', value: '6', changed: false }], output: '' },
          { step: 8, lineNumber: 5, action: 'num = 6 → even! total = 6 + 6 = 12', conditionLabel: 'num % 2 === 0', conditionResult: 'True', iteration: 6, callStack: ['<global>', 'sumEvenNumbers'], variables: [{ name: 'num', type: 'number', value: '6', changed: true }, { name: 'total', type: 'number', value: '12', changed: true }], output: '' },
          { step: 9, lineNumber: 8, action: 'Return total (12)', conditionResult: 'N/A', callStack: ['<global>', 'sumEvenNumbers'], variables: [{ name: 'total', type: 'number', value: '12', changed: false }], output: '' },
          { step: 10, lineNumber: 12, action: 'Log result to console', conditionResult: 'N/A', callStack: ['<global>'], variables: [{ name: 'result', type: 'number', value: '12', changed: true }], output: 'Even sum: 12' },
        ],
      },
      bugs: [
        {
          lineNumber: 4,
          severity: 'edge-case',
          category: 'edge-case',
          title: 'Non-integer or non-number values',
          rootCause: 'If `numbers` contains strings like `"4"` or floats, `% 2 === 0` can misbehave silently.',
          whyItHappens: 'JavaScript `%` coerces numeric strings to numbers.',
          correctedLine: 'if (typeof num === "number" && Number.isInteger(num) && num % 2 === 0) {',
          whyCorrectionWorks: 'Guards ensure only true integer numbers are evaluated.',
        },
      ],
      improvements: {
        beginner: {
          title: 'Beginner-friendly (explicit guards)',
          readabilityNote: 'Very easy to trace step by step with clear variable names.',
          performanceNote: 'Single pass O(n) with zero extra arrays created.',
          complexity: 'Time O(n) · Space O(1)',
          code: `function sumEvenNumbers(numbers) {
  let total = 0;
  for (const num of numbers) {
    if (typeof num === "number" && num % 2 === 0) {
      total = total + num;
    }
  }
  return total;
}`,
        },
        clean: {
          title: 'Clean & Functional (filter + reduce)',
          readabilityNote: 'Expressive pipeline that reads like English.',
          performanceNote: 'Creates one temporary array from `filter`.',
          complexity: 'Time O(n) · Space O(n)',
          code: `const sumEvenNumbers = (numbers) =>
  numbers
    .filter((num) => num % 2 === 0)
    .reduce((sum, num) => sum + num, 0);`,
        },
        optimized: {
          title: 'Optimized (single-pass reduce)',
          readabilityNote: 'Concise while avoiding intermediate array allocation.',
          performanceNote: 'Best memory profile in JS engines with O(1) extra space.',
          complexity: 'Time O(n) · Space O(1)',
          code: `const sumEvenNumbers = (numbers) =>
  numbers.reduce((sum, num) => (num % 2 === 0 ? sum + num : sum), 0);`,
        },
      },
      mermaidFlowchart: `flowchart TD
  Start([Start]) --> Sample[sample = 1..6]
  Sample --> Call[Call sumEvenNumbers]
  Call --> Init[total = 0]
  Init --> Loop{Next num in numbers?}
  Loop -->|Yes| Even{num % 2 === 0?}
  Even -->|True| Add[total += num]
  Even -->|False| Loop
  Add --> Loop
  Loop -->|No| Ret[Return total]
  Ret --> Out[console.log Even sum]
  Out --> End([End])`,
      suggestedQuestions: [
        'What is the difference between `==` and `===`?',
        'Why did we use `let` for `total` and `const` for `num`?',
        'How does `reduce` work compared to `for...of`?',
      ],
      modelUsed: 'seed-demo',
    },
    chatMessages: [],
  },
];

export const CODE_TEMPLATES: Array<{ label: string; language: 'java' | 'python' | 'javascript' | 'cpp'; code: string }> = [
  {
    label: 'Java Loop',
    language: 'java',
    code: `class Main {
    public static void main(String[] args) {
        int a = 10;
        int b = 20;
        int sum = a + b;
        System.out.println("Sum is: " + sum);
    }
}`,
  },
  {
    label: 'Python Fibonacci',
    language: 'python',
    code: `def fibonacci(n):
    a, b = 0, 1
    result = []
    for _ in range(n):
        result.append(a)
        a, b = b, a + b
    return result

print(fibonacci(7))`,
  },
  {
    label: 'JS Sandbox',
    language: 'javascript',
    code: `function findMax(nums) {
  let max = nums[0];
  for (const n of nums) {
    if (n > max) {
      max = n;
    }
  }
  return max;
}

const scores = [42, 87, 19, 95, 63];
console.log("Highest score:", findMax(scores));`,
  },
  {
    label: 'C++ Condition',
    language: 'cpp',
    code: `#include <iostream>
using namespace std;

int main() {
    int score = 78;
    if (score >= 80) {
        cout << "Grade A+" << endl;
    } else if (score >= 60) {
        cout << "Grade B" << endl;
    } else {
        cout << "Needs Practice" << endl;
    }
    return 0;
}`,
  },
];
