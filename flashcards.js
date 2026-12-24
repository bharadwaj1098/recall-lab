const flashcardDetails = {
  "contains-duplicate": {
    "prompt": "Decide whether any number appears more than once.",
    "sample": "[8, 3, 5, 3]",
    "cue": "Test membership before adding each number to the set.",
    "walkthrough": "After adding 8, 3, and 5, the final 3 is already present. Return true."
  },
  "valid-anagram": {
    "prompt": "Decide whether two strings have exactly the same character counts.",
    "sample": "s = \"spent\", t = \"pents\"",
    "cue": "Matching length is only the first check. Every character count must cancel.",
    "walkthrough": "Count the letters in \"spent\", then subtract the letters in \"pents\". Every count reaches zero, so return true."
  },
  "two-sum": {
    "prompt": "Find the zero-based indices of two different entries that add to the target.",
    "sample": "nums = [6, 4, 9, 2], target = 11",
    "cue": "Check the needed partner before storing the current number.",
    "walkthrough": "When 2 appears at index 3, the needed value 9 is already stored at index 2. Return [2, 3]."
  },
  "group-anagrams": {
    "prompt": "Group words that can be rearranged into one another.",
    "sample": "[\"stale\", \"tales\", \"sleet\"]",
    "cue": "A sorted word gives all its rearrangements the same key.",
    "walkthrough": "Both \"stale\" and \"tales\" have key \"aelst\", while \"sleet\" has key \"eelst\". Return [[\"stale\", \"tales\"], [\"sleet\"]] in any group order."
  },
  "valid-sudoku": {
    "prompt": "Check for repeated digits in any filled row, column, or 3 × 3 box.",
    "sample": "A 9 × 9 board has 4 at row 1, col 2 and row 3, col 3. All other cells are empty.",
    "cue": "Each digit belongs to three sets. Compute its box with integer-divided row and column indices.",
    "walkthrough": "The two 4s share neither row nor column. They share the upper-left box, so return false."
  },
  "longest-consecutive-sequence": {
    "prompt": "Find the length of the longest run of consecutive values, regardless of input order.",
    "sample": "[14, 3, 5, 4, 9, 6]",
    "cue": "Only start counting at a number whose predecessor is absent.",
    "walkthrough": "Start at 3 because 2 is missing. Membership checks find 4, 5, and 6 before 7 is absent. The longest length is 4."
  },
  "copy-list-with-random-pointer": {
    "prompt": "Deep-copy a linked list with Next and Random links.",
    "sample": "Nodes 0 → 1 have values [7, 8]. Their Random links are [1, 0].",
    "cue": "Create every clone before connecting links so all targets are available.",
    "walkthrough": "Make clones A and B for nodes 0 and 1. Set A.Next = B, A.Random = B, and B.Random = A. Return A, with both random links pointing at clones."
  },
  "product-of-array-except-self": {
    "prompt": "For each index, multiply all other entries without dividing.",
    "sample": "[2, 5, 3]",
    "cue": "Combine the product strictly left of the index with the product strictly right of it.",
    "walkthrough": "The prefix products are [1, 2, 10] and the suffix products are [15, 3, 1]. Pairwise multiplication gives [15, 6, 10]."
  },
  "encode-and-decode-strings": {
    "prompt": "Pack a list of strings into one string and recover it exactly.",
    "sample": "[\"g#\", \"\", \"run\"]",
    "cue": "A byte count marks each item's boundary even when it contains the separator.",
    "walkthrough": "Encode as \"2#g#0#3#run\". Read lengths 2, 0, and 3 to recover [\"g#\", \"\", \"run\"], including the embedded # and empty item."
  },
  "valid-palindrome": {
    "prompt": "Check whether a string reads the same both ways after ignoring case and punctuation.",
    "sample": "\"No 'x' on\"",
    "cue": "Skip characters that are not letters or digits before comparing the ends.",
    "walkthrough": "The remaining lowercase characters are \"noxon\". Compare n with n and o with o, then reach the center. Return true."
  },
  "two-sum-ii-input-array-is-sorted": {
    "prompt": "Find the one-based indices of two sorted entries that add to the target.",
    "sample": "numbers = [1, 4, 7, 12], target = 11",
    "cue": "When the sum is too large, the right entry cannot pair with any remaining left entry.",
    "walkthrough": "The ends give 13, so move right inward. Then 1 + 7 is too small, so move left inward. The target is 4 + 7 at [2, 3]."
  },
  "3sum": {
    "prompt": "Find each distinct value triple whose sum is zero.",
    "sample": "[3, -2, 0, 2, -1]",
    "cue": "After sorting, fix one value and use two pointers to find its complementing pair.",
    "walkthrough": "In [-2, -1, 0, 2, 3], fixing -2 finds pairs (-1, 3) and (0, 2). The two triples are [-2, -1, 3] and [-2, 0, 2]."
  },
  "container-with-most-water": {
    "prompt": "Choose two walls that hold the most water between them.",
    "sample": "[2, 6, 4, 5]",
    "cue": "The shorter wall limits the area. Moving the taller wall inward cannot beat that bound.",
    "walkthrough": "The ends hold 2 × 3 = 6. Move past height 2, then heights 6 and 5 hold 5 × 2 = 10. The maximum area is 10."
  },
  "trapping-rain-water": {
    "prompt": "Compute how much water remains above the bars after rain.",
    "sample": "[3, 0, 2, 0, 4]",
    "cue": "Process the side with the lower running maximum, since it determines the water level there.",
    "walkthrough": "The right boundary is 4, and the left maximum before the final bar is 3. The three dips hold 3, 1, and 3 units. Return 7."
  },
  "longest-substring-without-repeating-characters": {
    "prompt": "Find the length of the longest contiguous substring with distinct characters.",
    "sample": "\"pqrpqt\"",
    "cue": "A repeated character only forces the left edge past its last occurrence inside the window.",
    "walkthrough": "The second p moves the start past the first p, and the second q moves it past the first q. Appending t leaves \"rpqt\", so return 4."
  },
  "longest-repeating-character-replacement": {
    "prompt": "Find the longest substring that can be made uniform with at most k edits.",
    "sample": "s = \"BBACBB\", k = 1",
    "cue": "The number of edits is the window length minus its highest character count.",
    "walkthrough": "\"BBAC\" needs two edits, so the window must shrink. \"CBB\" needs just one, and no length-four window works. Return 3."
  },
  "permutation-in-string": {
    "prompt": "Check whether the second string contains a rearrangement of the first.",
    "sample": "s1 = \"cab\", s2 = \"aacbb\"",
    "cue": "Only compare windows the length of the first string, and compare their counts.",
    "walkthrough": "The first window \"aac\" has an extra a. Sliding once gives \"acb\", whose counts match \"cab\". Return true."
  },
  "minimum-window-substring": {
    "prompt": "Find the shortest substring that supplies all required character copies.",
    "sample": "s = \"CABDAC\", t = \"AAB\"",
    "cue": "Stay aware of required multiplicity, then trim the left edge as long as coverage survives.",
    "walkthrough": "The window \"CABDA\" first supplies two As and one B. Drop the leading C to get \"ABDA\". Removing its left A breaks coverage, so return \"ABDA\"."
  },
  "sliding-window-maximum": {
    "prompt": "Report the maximum in each window of k consecutive values.",
    "sample": "nums = [4, 2, 6, 1, 5], k = 2",
    "cue": "Keep descending candidates by index and drop expired indices even if their values are large.",
    "walkthrough": "The first window's maximum is 4. Incoming 6 drops the smaller candidates and remains at the front for two windows. After 6 expires, 5 wins, giving [4, 6, 6, 5]."
  },
  "valid-parentheses": {
    "prompt": "Check whether brackets close the most recently opened matching pair.",
    "sample": "\"[{()}]\"",
    "cue": "Push the closer you expect and require each actual closer to match the top.",
    "walkthrough": "The openings expect ], }, and ) in that order. The last three characters consume those expectations in reverse, leaving an empty stack. Return true."
  },
  "min-stack": {
    "prompt": "Support stack operations and return the current minimum in constant time.",
    "sample": "Push(5), Push(2), Push(2), Pop(), GetMin(), Pop(), GetMin()",
    "cue": "Each stack entry remembers the minimum at its own depth, including ties.",
    "walkthrough": "The minimums stored at the three depths are 5, 2, and 2. The first pop leaves a minimum of 2, and the second restores 5."
  },
  "evaluate-reverse-polish-notation": {
    "prompt": "Evaluate an expression whose operators come after their operands.",
    "sample": "[\"9\", \"2\", \"-\", \"3\", \"/\"]",
    "cue": "The first value popped is the right operand, especially for subtraction and division.",
    "walkthrough": "Pop 2 and then 9 to produce 9 − 2 = 7. Divide 7 by 3 and truncate toward zero. Return 2."
  },
  "daily-temperatures": {
    "prompt": "Find how many days each entry waits for a strictly warmer temperature.",
    "sample": "[66, 64, 64, 68]",
    "cue": "Keep unresolved indices. An equal temperature never resolves a wait.",
    "walkthrough": "The two 64s stay unresolved until 68, which also resolves 66. Their distances to the final day give [3, 2, 1, 0]."
  },
  "car-fleet": {
    "prompt": "Count groups that reach the target together without overtaking.",
    "sample": "target = 12, position = [9, 5, 2], speed = [1, 3, 2]",
    "cue": "Scan nearest to farthest and merge any car that could reach no later than the fleet ahead.",
    "walkthrough": "The leading car reaches in 3 time units. The second car would take 7/3, so it joins the leader. The last car takes 5 and forms a second fleet."
  },
  "largest-rectangle-in-histogram": {
    "prompt": "Find the largest rectangle formed by consecutive histogram bars.",
    "sample": "[4, 2, 5, 3]",
    "cue": "A shorter bar fixes the right edge of every taller rectangle it pops.",
    "walkthrough": "Height 2 ends the rectangle at height 4. The final height-2 rectangle spans all four bars for area 8, beating the height-3 rectangle spanning the last two for area 6. Return 8."
  },
  "binary-search": {
    "prompt": "Find a target's zero-based index in a sorted array, or return -1.",
    "sample": "nums = [-5, -1, 2, 9, 12], target = 9",
    "cue": "Sorted order lets you keep just one half after comparing the midpoint.",
    "walkthrough": "Index 2 holds 2, which is too small. Keep indices 3 and 4, then compare index 3. Return 3."
  },
  "search-a-2d-matrix": {
    "prompt": "Find whether a matrix contains the target when rows form one globally sorted sequence.",
    "sample": "matrix = [[2, 5, 8], [11, 14, 20]], target = 14",
    "cue": "Treat the matrix as a flat array. Divide an index by the column count for the row and take the remainder for the column.",
    "walkthrough": "Flat index 2 holds 8, so move right. Flat index 4 maps to row 1, column 1 and contains 14. Return true."
  },
  "koko-eating-bananas": {
    "prompt": "Find the smallest integer speed that finishes all piles within h hours.",
    "sample": "piles = [4, 8, 10], h = 6",
    "cue": "Faster speeds can only decrease the sum of rounded-up hours per pile.",
    "walkthrough": "Speed 4 needs 1 + 2 + 3 = 6 hours. Speed 3 needs 2 + 3 + 4 = 9 hours, so the minimum is 4."
  },
  "find-minimum-in-rotated-sorted-array": {
    "prompt": "Find the smallest value in a rotated sorted array with distinct elements.",
    "sample": "[8, 11, 13, 2, 4, 5]",
    "cue": "Compare the midpoint with the right edge to locate the side containing the rotation break.",
    "walkthrough": "The midpoint value 13 exceeds 5, so keep [2, 4, 5]. Its midpoint 4 is below 5, so keep [2, 4]. Compare 2 with 4 and return 2."
  },
  "search-in-rotated-sorted-array": {
    "prompt": "Find the target's index in a rotated sorted array with distinct elements.",
    "sample": "nums = [9, 12, 14, 2, 3, 7], target = 3",
    "cue": "At least one half is sorted. Its endpoints tell you whether the target can be there.",
    "walkthrough": "At midpoint 14, the sorted left half covers values from 9 to 14, so move right. The next midpoint contains 3 at index 4."
  },
  "median-of-two-sorted-arrays": {
    "prompt": "Find the median of two sorted arrays without merging them.",
    "sample": "a = [2, 9], b = [1, 5, 8, 12]",
    "cue": "Binary-search a partition of the shorter array until neither left boundary exceeds the opposite right boundary.",
    "walkthrough": "Put [2] and [1, 5] on the left. The largest left value is 5 and the smallest right value is 8. Their average is 6.5."
  },
  "time-based-key-value-store": {
    "prompt": "For a key and a query time, return its latest value at or before that time.",
    "sample": "Set(\"mode\", \"warm\", 2), Set(\"mode\", \"ready\", 7), Get(\"mode\", 6), Get(\"mode\", 8)",
    "cue": "Search for the first timestamp strictly after the query, then take its predecessor.",
    "walkthrough": "At time 6, the first timestamp too late is 7, so return \"warm\" from time 2. At time 8, no timestamp is too late, so return \"ready\" from time 7."
  },
  "reverse-linked-list": {
    "prompt": "Reverse all Next links and return the new head.",
    "sample": "7 → 4 → 9",
    "cue": "Save the next node before changing the current link.",
    "walkthrough": "Point 7 at nil, 4 at 7, and 9 at 4 while following the saved links. Return 9 → 4 → 7."
  },
  "merge-two-sorted-lists": {
    "prompt": "Merge two sorted linked lists by joining their nodes in order.",
    "sample": "2 → 6 and 1 → 5 → 8",
    "cue": "Compare the two current heads and append the smaller one.",
    "walkthrough": "Take 1, then 2, then 5, then 6. Once the first list is empty, attach 8. The result is 1 → 2 → 5 → 6 → 8."
  },
  "reorder-list": {
    "prompt": "Interleave a list's nodes from the front and back without changing their values.",
    "sample": "2 → 4 → 6 → 8 → 10",
    "cue": "Split near the middle, reverse the second half, and weave the two lists together.",
    "walkthrough": "Split into 2 → 4 → 6 and 8 → 10, then reverse the second half. Alternating nodes gives 2 → 10 → 4 → 8 → 6."
  },
  "remove-nth-node-from-end-of-list": {
    "prompt": "Remove the nth node counting backward from the tail.",
    "sample": "4 → 1 → 6 → 8, n = 3",
    "cue": "Keep two pointers n nodes apart and use a dummy head so deleting the first node works too.",
    "walkthrough": "After the fast pointer reaches the tail, the slow pointer is at 4, just before the node to remove. Skip 1 and return 4 → 6 → 8."
  },
  "add-two-numbers": {
    "prompt": "Add numbers stored as linked lists with the least significant digit first.",
    "sample": "9 → 8 and 7 → 2",
    "cue": "Keep a carry separate from the output digit at every step.",
    "walkthrough": "9 + 7 writes 6 and carries 1. Then 8 + 2 + 1 writes 1 and carries 1 again. Append the final carry to get 6 → 1 → 1."
  },
  "reverse-nodes-in-k-group": {
    "prompt": "Reverse each complete block of k nodes and leave any short final block alone.",
    "sample": "2 → 4 → 6 → 8 → 10, k = 2",
    "cue": "Find the end of each complete block before changing any links.",
    "walkthrough": "Reverse the first two pairs and reconnect them. The final node cannot form a pair, so return 4 → 2 → 8 → 6 → 10."
  },
  "linked-list-cycle": {
    "prompt": "Detect whether following Next links ever returns to a previously visited node.",
    "sample": "3 → 8 → 4 → 6, with 6.Next pointing to 8",
    "cue": "Inside a cycle, a two-step pointer eventually catches a one-step pointer.",
    "walkthrough": "After three rounds, both pointers reach node 6. That meeting proves there is a cycle, so return true."
  },
  "find-the-duplicate-number": {
    "prompt": "Find the repeated number in an array of n + 1 entries whose values are in 1 through n.",
    "sample": "[2, 4, 1, 3, 4]",
    "cue": "Use each array value as the next index. The entrance to the cycle has two incoming routes.",
    "walkthrough": "From index 0 the route follows 0 → 2 → 1 → 4 → 4. The cycle begins at 4, so the repeated number is 4."
  },
  "lru-cache": {
    "prompt": "Store up to capacity keys and evict the least recently used key when inserting into a full cache.",
    "sample": "capacity = 2. Put(8, 80), Put(3, 30), Get(8), Put(6, 60), Get(3)",
    "cue": "Map a key directly to a doubly linked list node and move every touched entry to the most-recent end.",
    "walkthrough": "Get(8) returns 80 and makes key 8 most recent. Inserting key 6 evicts key 3, so the last Get(3) returns -1."
  },
  "invert-binary-tree": {
    "prompt": "Swap the left and right child of every node.",
    "sample": "Tree [5, 2, 8, 1, 3] in level order",
    "cue": "Swapping just the root is insufficient. Apply the same operation inside both subtrees.",
    "walkthrough": "Root 5 swaps 2 and 8. Node 2 also swaps its children 1 and 3. The inverted level order is [5, 8, 2, null, null, 3, 1]."
  },
  "maximum-depth-of-binary-tree": {
    "prompt": "Count nodes on the longest path from the root to a leaf.",
    "sample": "Tree [7, 3, 9, null, 5] in level order",
    "cue": "Each node adds one to the larger depth returned by its children.",
    "walkthrough": "Node 5 gives depth 1, so node 3 gives 2. Node 9 gives 1. The root returns 1 + max(2, 1) = 3."
  },
  "diameter-of-binary-tree": {
    "prompt": "Find the number of edges on the longest path between any two nodes.",
    "sample": "Tree [8, 4, null, 2, 6, 1, null, null, 7] in level order",
    "cue": "To a parent, return one branch's depth. For a path through the current node, add both children's depths.",
    "walkthrough": "The path 1 → 2 → 4 → 6 → 7 uses four edges and never reaches root 8. The diameter is 4."
  },
  "balanced-binary-tree": {
    "prompt": "Check whether every node's child heights differ by at most one.",
    "sample": "Tree [4, 2, null, 1] in level order",
    "cue": "Compute heights from the leaves upward and reject as soon as a difference exceeds one.",
    "walkthrough": "Node 2 has child heights 1 and 0. Root 4 has heights 2 and 0, so the tree is not balanced."
  },
  "same-tree": {
    "prompt": "Decide whether two trees have identical values and identical structure.",
    "sample": "p = [4, 2, 7], q = [4, 7, 2] in level order",
    "cue": "Compare corresponding positions, including null children and which side each child occupies.",
    "walkthrough": "Both roots equal 4, but their left children are 2 and 7. The mismatch is enough to return false."
  },
  "subtree-of-another-tree": {
    "prompt": "Decide whether a complete subtree rooted at one node matches the second tree.",
    "sample": "tree = [9, 4, 12, 2, 6], candidate = [4, 2, 6] in level order",
    "cue": "A matching root value starts a full same-tree comparison, including null positions.",
    "walkthrough": "Root 9 is not a candidate. At node 4, both nodes' left and right branches match all the way down, so return true."
  },
  "lowest-common-ancestor-of-a-binary-search-tree": {
    "prompt": "Find the deepest BST node that is an ancestor of both selected nodes.",
    "sample": "Tree [10, 4, 17, 2, 7, 13, 21], p = 2, q = 7",
    "cue": "If both targets are on one side, descend there. Stop when the current value splits or equals a target.",
    "walkthrough": "Both values are below 10, so go left to 4. Now one value is on each side, so the lowest common ancestor is node 4."
  },
  "count-good-nodes-in-binary-tree": {
    "prompt": "Count nodes whose value is at least every value earlier on their path from the root.",
    "sample": "Tree [5, 3, 8, 5, null, 7, 9] in level order",
    "cue": "Pass the largest ancestor value down each path, even if an intermediate node is smaller.",
    "walkthrough": "Root 5 qualifies. Node 3 does not, but its child 5 still meets the root's maximum. On the right, 8 and 9 qualify while 7 fails, for 4 good nodes."
  },
  "validate-binary-search-tree": {
    "prompt": "Check whether all values satisfy strict BST ordering throughout the tree.",
    "sample": "Tree [10, 4, 15, null, null, 8, 20] in level order",
    "cue": "Carry the allowed lower and upper bounds from every ancestor, not just the parent.",
    "walkthrough": "Node 8 is less than its parent 15, but it belongs to root 10's right subtree and must exceed 10. Return false."
  },
  "kth-smallest-element-in-a-bst": {
    "prompt": "Find the kth value in sorted order in a BST.",
    "sample": "Tree [8, 4, 11, 2, 6] in level order, k = 3",
    "cue": "Inorder traversal visits the left subtree, the node, and then the right subtree in ascending order.",
    "walkthrough": "Visit 2 first, then 4, then 6. Stop on the third visit and return 6."
  },
  "construct-binary-tree-from-preorder-and-inorder-traversal": {
    "prompt": "Rebuild the tree from its preorder and inorder traversal values.",
    "sample": "preorder = [5, 2, 4, 8], inorder = [2, 4, 5, 8]",
    "cue": "The first remaining preorder value is the root. Its position in inorder splits the two subtrees.",
    "walkthrough": "Root 5 splits inorder into [2, 4] and [8]. The left subtree starts at 2 and has right child 4. The reconstructed level order is [5, 2, 8, null, 4]."
  },
  "binary-tree-maximum-path-sum": {
    "prompt": "Find the largest sum of values on any nonempty path through the tree.",
    "sample": "Tree [3, -4, 6, null, null, 2, 9] in level order",
    "cue": "A path can join two positive branches at one node, but only one branch can extend upward.",
    "walkthrough": "Through node 6, joining children 2 and 9 gives 17. Extending the 9 branch through root 3 gives 3 + 6 + 9 = 18, which is the maximum."
  },
  "serialize-and-deserialize-binary-tree": {
    "prompt": "Encode a tree so that decoding restores its values and shape.",
    "sample": "Tree [8, null, 3, 1] in level order",
    "cue": "Explicit null markers preserve where the missing children belong.",
    "walkthrough": "A preorder encoding is \"8,#,3,1,#,#,#\", where # means nil. Reading a node and then its left and right subtrees reconstructs [8, null, 3, 1]."
  },
  "binary-tree-level-order-traversal": {
    "prompt": "Group node values by depth from top to bottom.",
    "sample": "Tree [6, 2, 9, null, 4, 8] in level order",
    "cue": "Take the current queue length before adding children so one result row equals one depth.",
    "walkthrough": "The queue first yields 6, then the two nodes 2 and 9. Those enqueue 4 and 8 for the next depth. Return [[6], [2, 9], [4, 8]]."
  },
  "binary-tree-right-side-view": {
    "prompt": "Return the rightmost node visible at each tree depth.",
    "sample": "Tree [6, 2, 9, null, 4, null, null, 3] in level order",
    "cue": "The last value at each breadth-first level is visible even if it comes from the root's left subtree.",
    "walkthrough": "The first two levels end at 6 and 9. Deeper levels contain only 4 and then 3, so return [6, 9, 4, 3]."
  },
  "implement-trie-prefix-tree": {
    "prompt": "Implement insertion, whole-word lookup, and prefix lookup.",
    "sample": "Insert(\"goat\"), Search(\"go\"), StartsWith(\"go\"), Search(\"goat\")",
    "cue": "Reaching an existing prefix is enough for StartsWith. Search requires an end-of-word marker.",
    "walkthrough": "The path g → o exists but does not end a word, so Search(\"go\") is false and StartsWith(\"go\") is true. The path for \"goat\" ends at a marked node, so the final search is true."
  },
  "design-add-and-search-words-data-structure": {
    "prompt": "Store words and search patterns in which a dot can match any one character.",
    "sample": "Add(\"code\"), Add(\"cove\"), Search(\"co.e\"), Search(\"c.de\"), Search(\"co.\")",
    "cue": "A dot branches across existing children one level at a time. The last node still needs an end marker.",
    "walkthrough": "The first two queries reach \"code\" or \"cove\". The last query only reaches a three-letter prefix, so the results are true, true, and false."
  },
  "word-search-ii": {
    "prompt": "Find all dictionary words present along adjacent cells without reusing a cell.",
    "sample": "board = [[g,o],[e,w]], words = [\"go\", \"gow\", \"goo\"]",
    "cue": "A trie prefix tells you whether to continue the grid path. Mark the current cell until you backtrack.",
    "walkthrough": "From g, move right to o and mark \"go\" found. Moving down reaches w and finds \"gow\". There is no second o to extend the path to \"goo\", so return [\"go\", \"gow\"] in either order."
  },
  "top-k-frequent-elements": {
    "prompt": "Return the k values that occur most often.",
    "sample": "nums = [8, 5, 8, 2, 5, 8], k = 2",
    "cue": "Count first. In a size-k min heap, the least frequent retained value is the one a new contender must beat.",
    "walkthrough": "The counts are 8 → 3, 5 → 2, and 2 → 1. The heap retains 8 and 5, so return those values in either order."
  },
  "merge-k-sorted-lists": {
    "prompt": "Merge several sorted linked lists into one sorted list.",
    "sample": "[2 → 8, 3 → 4, 1 → 7]",
    "cue": "The heap needs only the first unmerged node from each list.",
    "walkthrough": "Start with heads 2, 3, and 1. Pop 1 and insert its successor 7. Repeating yields 1 → 2 → 3 → 4 → 7 → 8."
  },
  "last-stone-weight": {
    "prompt": "Repeatedly smash the two heaviest stones and return the last weight, or zero.",
    "sample": "stones = [11, 6, 5, 2]",
    "cue": "A max heap gives the two heaviest stones after every smash and insertion.",
    "walkthrough": "Smashing 11 and 6 puts a 5 back. The two 5s destroy each other, leaving 2. Return 2."
  },
  "k-closest-points-to-origin": {
    "prompt": "Return k points closest to (0, 0).",
    "sample": "points = [[3,1], [0,-2], [-1,1]], k = 2",
    "cue": "Squared distances preserve distance order. A size-k max heap gives quick access to the farthest retained point.",
    "walkthrough": "The squared distances are 10, 4, and 2. Drop [3,1] and return [[0,-2], [-1,1]] in either order."
  },
  "kth-largest-element-in-an-array": {
    "prompt": "Find the kth value in descending order, counting duplicates.",
    "sample": "nums = [8, 2, 8, 6, 5], k = 3",
    "cue": "Keep the k largest entries. The smallest retained entry is the kth largest overall.",
    "walkthrough": "The retained entries are 8, 8, and 6. Both copies of 8 count, so the answer is 6."
  },
  "task-scheduler": {
    "prompt": "Find the shortest schedule when identical tasks need at least n other slots between them.",
    "sample": "tasks = [A,A,A,B,B,C], n = 2",
    "cue": "The most frequent task defines compulsory gaps. Fit other tasks into those gaps before adding idle slots.",
    "walkthrough": "The A tasks occupy slots 1, 4, and 7 at the earliest. One schedule is A, B, C, A, B, idle, A. Return 7."
  },
  "design-twitter": {
    "prompt": "Return up to ten newest posts from the user and the people they currently follow.",
    "sample": "Post(1, 41), Post(2, 51), Follow(1, 2), Feed(1), Unfollow(1, 2), Feed(1)",
    "cue": "Keep per-user post histories and merge the newest available post from each followed timeline.",
    "walkthrough": "Once user 1 follows user 2, post 51 appears before post 41 because it is newer. After unfollowing, the feed contains only post 41."
  },
  "kth-largest-element-in-a-stream": {
    "prompt": "Return the kth largest value after each insertion into the stream.",
    "sample": "k = 2, initial = [2, 7], add 5, then 9",
    "cue": "A min heap of size k can discard any incoming value below its root.",
    "walkthrough": "Adding 5 leaves the top two values 5 and 7, so return 5. Adding 9 pushes out 5, leaving 7 and 9, so return 7."
  },
  "find-median-from-data-stream": {
    "prompt": "Return the median of all values inserted so far.",
    "sample": "Add(7), Add(2), Median(), Add(4), Median()",
    "cue": "Maintain a max heap for the lower half and a min heap for the upper half, with sizes differing by at most one.",
    "walkthrough": "After the first two inserts, the boundary values are 2 and 7, so the median is 4.5. Inserting 4 puts it at the middle of [2, 4, 7], so the next median is 4."
  },
  "generate-parentheses": {
    "prompt": "Generate all balanced sequences that use exactly n pairs of parentheses.",
    "sample": "n = 2",
    "cue": "Open a pair while any opens remain. Close only when there is an unmatched open.",
    "walkthrough": "Starting with \"(\", a second open leads to \"(())\". Closing immediately leads to \"()()\". These are the two results."
  },
  "subsets": {
    "prompt": "List every subset of a list of distinct values.",
    "sample": "[2, 7]",
    "cue": "Each element gives two branches, include it or skip it.",
    "walkthrough": "Skipping 2 leaves [] and [7]. Including 2 leaves [2] and [2, 7]. Return all four subsets."
  },
  "combination-sum": {
    "prompt": "Find combinations that sum to a target when each candidate can be reused.",
    "sample": "candidates = [2, 5, 6], target = 8",
    "cue": "Keep the current candidate index when reusing it, and move forward to avoid reordering the same combination.",
    "walkthrough": "Reuse 2 four times, or pick 2 and then 6. After choosing 5, the remaining 3 cannot be filled without revisiting a smaller index, so the results are [[2, 2, 2, 2], [2, 6]]."
  },
  "permutations": {
    "prompt": "List all orders of a list of distinct values.",
    "sample": "[4, 9, 2]",
    "cue": "At each position, choose one unused value and release it on backtrack.",
    "walkthrough": "Starting with 4 yields [4, 9, 2] and [4, 2, 9]. Starting with 9 yields [9, 4, 2] and [9, 2, 4]. Starting with 2 yields [2, 4, 9] and [2, 9, 4]."
  },
  "subsets-ii": {
    "prompt": "List distinct subsets when a value can occur more than once.",
    "sample": "[3, 3, 8]",
    "cue": "Sort first and skip equal sibling choices at the same recursion depth.",
    "walkthrough": "The first 3 can be followed by the second 3 on a deeper branch. Skip the duplicate root-level choice so the result is [[], [3], [3, 3], [3, 3, 8], [3, 8], [8]]."
  },
  "combination-sum-ii": {
    "prompt": "Find unique combinations that reach a target when each input position can be used once.",
    "sample": "candidates = [2, 2, 3, 6, 7], target = 7",
    "cue": "Sort, skip duplicate sibling choices, and advance the starting index after each pick.",
    "walkthrough": "Use both positions holding 2 and then 3 to get [2, 2, 3]. The standalone 7 is also valid. Return [[2, 2, 3], [7]]."
  },
  "word-search": {
    "prompt": "Check whether neighboring grid cells spell a word without revisiting a cell.",
    "sample": "board = [[m,a,o],[t,p,s]], word = \"maps\"",
    "cue": "DFS follows the next character and marks the current cell until that branch ends.",
    "walkthrough": "From m at (0,0), go right to a, down to p, then right to s. All cells are distinct, so return true."
  },
  "palindrome-partitioning": {
    "prompt": "Find every way to split the string into palindromic chunks.",
    "sample": "s = \"baab\"",
    "cue": "Choose the next palindromic prefix, then backtrack over the suffix.",
    "walkthrough": "Single letters give [\"b\",\"a\",\"a\",\"b\"]. Taking \"aa\" in the middle gives [\"b\",\"aa\",\"b\"], and taking the whole string gives [\"baab\"]."
  },
  "letter-combinations-of-a-phone-number": {
    "prompt": "Build every letter string represented by the keypad digits.",
    "sample": "digits = \"72\"",
    "cue": "Each digit contributes exactly one letter at its own position.",
    "walkthrough": "Pair each of p, q, r, s with a, b, c. The twelve outputs are pa, pb, pc, qa, qb, qc, ra, rb, rc, sa, sb, and sc."
  },
  "n-queens": {
    "prompt": "Place one queen per row so no two queens attack each other.",
    "sample": "n = 4",
    "cue": "Track occupied columns and the two diagonal keys row − col and row + col.",
    "walkthrough": "The zero-based column sequences [1,3,0,2] and [2,0,3,1] both avoid every occupied key. They give the two boards, with a Q at each listed column and dots elsewhere."
  },
  "number-of-islands": {
    "prompt": "Count the four-directionally connected groups of land.",
    "sample": "grid = [[\"1\",\"0\",\"1\"],[\"1\",\"0\",\"1\"],[\"0\",\"1\",\"0\"]]",
    "cue": "Each unvisited land cell starts one flood fill that marks its whole island.",
    "walkthrough": "The two left cells connect, and so do the two right cells. The lower middle cell only touches them diagonally, so the answer is 3."
  },
  "max-area-of-island": {
    "prompt": "Find the largest number of cells in one four-directional island.",
    "sample": "grid = [[1,1,0],[0,1,0],[1,0,1]]",
    "cue": "Flood fill from an unvisited 1 and count each cell just once.",
    "walkthrough": "The top-left pair reaches the center, giving area 3. Both bottom corners are isolated, so the largest area is 3."
  },
  "surrounded-regions": {
    "prompt": "Flip O cells that cannot reach the board edge through other O cells.",
    "sample": "board = [[\"X\",\"O\",\"X\",\"X\"],[\"X\",\"O\",\"X\",\"X\"],[\"X\",\"X\",\"O\",\"X\"],[\"X\",\"X\",\"X\",\"X\"]]",
    "cue": "Mark the O cells reachable from the border before changing any cells.",
    "walkthrough": "The O in the top row protects the O directly below it. The third-row O has no route out, so the result is [[\"X\",\"O\",\"X\",\"X\"],[\"X\",\"O\",\"X\",\"X\"],[\"X\",\"X\",\"X\",\"X\"],[\"X\",\"X\",\"X\",\"X\"]]."
  },
  "rotting-oranges": {
    "prompt": "Find how many minutes pass before every fresh orange is rotten.",
    "sample": "grid = [[2,1,0,1,2]]",
    "cue": "Start from all rotten oranges together and advance one breadth-first layer per minute.",
    "walkthrough": "At minute 1 each outer rotten orange reaches the fresh neighbor next to it. No fresh oranges remain, so return 1."
  },
  "walls-and-gates": {
    "prompt": "Fill each empty room with its shortest distance to any gate.",
    "sample": "rooms = [[0,INF,INF],[INF,-1,0]], INF = 2147483647",
    "cue": "Spread from every gate at once so a room's first visit uses its nearest gate.",
    "walkthrough": "The rooms beside either gate are reached in one step. The wall stays put and the result is [[0,1,1],[1,-1,0]]."
  },
  "clone-graph": {
    "prompt": "Make a deep copy of the connected graph starting at node 1.",
    "sample": "adjacency lists = [[2,3],[1,3],[1,2]]",
    "cue": "Record each clone before following neighbors so a cycle points back to the same clone.",
    "walkthrough": "Create copies of 1, 2, and 3 and reconnect the triangle through the map. The new graph has adjacency lists [[2,3],[1,3],[1,2]], with no original nodes reused."
  },
  "pacific-atlantic-water-flow": {
    "prompt": "Find the cells whose water can reach both oceans.",
    "sample": "heights = [[1,3],[2,1]]",
    "cue": "Search backward from each ocean, stepping only to neighbors at least as high.",
    "walkthrough": "The high cells at (0,1) and (1,0) already touch both oceans. Each of the other cells is too low to reach the opposite ocean, so return [[0,1],[1,0]]."
  },
  "word-ladder": {
    "prompt": "Count the words in the shortest valid chain from the start word to the target.",
    "sample": "begin = \"cat\", end = \"dog\", words = [\"cot\",\"dot\",\"dog\",\"dag\"]",
    "cue": "One changed letter is one edge, so breadth-first search finds the shortest chain.",
    "walkthrough": "The first new word is \"cot\", followed by \"dot\" and then \"dog\". The chain contains 4 words including \"cat\"."
  },
  "course-schedule": {
    "prompt": "Decide whether every course can be taken after its prerequisites.",
    "sample": "courses = 4, pairs = [[2,0],[2,1],[3,2]]",
    "cue": "A course is ready when all incoming prerequisite edges have been removed.",
    "walkthrough": "Start with 0 and 1, then 2 becomes ready, which unlocks 3. All 4 courses can be taken, so return true."
  },
  "course-schedule-ii": {
    "prompt": "Produce one order that satisfies every prerequisite.",
    "sample": "courses = 4, pairs = [[1,0],[3,1],[2,3]]",
    "cue": "Count incoming edges and enqueue a course as soon as its count hits zero.",
    "walkthrough": "Only 0 is initially ready. Removing each dependency unlocks the next course in turn, giving [0,1,3,2]."
  },
  "alien-dictionary": {
    "prompt": "Infer a valid alphabet order from the sorted words.",
    "sample": "words = [\"za\",\"zb\",\"ca\",\"cb\"]",
    "cue": "For neighboring words, the first unequal letter supplies the ordering edge.",
    "walkthrough": "The pairs provide a before b and z before c. One valid order containing all four letters is \"azbc\"."
  },
  "redundant-connection": {
    "prompt": "Find the extra edge whose removal leaves a tree.",
    "sample": "edges = [[1,2],[2,3],[3,4],[1,4]]",
    "cue": "If two endpoints already have the same root, adding the edge creates a cycle.",
    "walkthrough": "The first three edges join all four nodes. The final edge joins nodes already in that component, so return [1,4]."
  },
  "number-of-connected-components-in-an-undirected-graph": {
    "prompt": "Count the separate sets of connected vertices.",
    "sample": "n = 5, edges = [[0,4],[4,2],[1,3]]",
    "cue": "Start at n and decrement only when an edge merges two different roots.",
    "walkthrough": "The first two unions create {0,2,4}. The third creates {1,3}, leaving 2 components."
  },
  "graph-valid-tree": {
    "prompt": "Check whether the undirected edges form one tree.",
    "sample": "n = 4, edges = [[0,1],[1,2],[2,0]]",
    "cue": "A tree must connect every node without ever unioning endpoints already connected.",
    "walkthrough": "Nodes 0, 1, and 2 form a cycle when [2,0] is added, and 3 is isolated. Return false."
  },
  "network-delay-time": {
    "prompt": "Compute when the signal reaches the last node from the source.",
    "sample": "times = [[1,2,6],[1,3,2],[3,2,1],[2,4,2]], n = 4, source = 1",
    "cue": "The delay is the maximum of the shortest distances from the source.",
    "walkthrough": "From 1, reach 3 at time 2 and use 3 to reach 2 at time 3 instead of 6. Node 4 is reached at time 5, the overall delay."
  },
  "swim-in-rising-water": {
    "prompt": "Find the earliest time a route connects the top-left and bottom-right cells.",
    "sample": "grid = [[0,3],[1,2]]",
    "cue": "The cost of a route is its highest cell elevation, so minimize that maximum.",
    "walkthrough": "The lower route crosses elevations 0, 1, and 2. The upper route needs elevation 3, so the earliest feasible time is 2."
  },
  "cheapest-flights-within-k-stops": {
    "prompt": "Find the least cost from the source to the destination within the stop limit.",
    "sample": "flights = [[0,1,2],[1,2,2],[2,3,2],[0,2,7],[0,3,12]], src = 0, dst = 3, k = 1",
    "cue": "At most k stops means k + 1 flights, so relax from the previous round only.",
    "walkthrough": "The cost-6 chain uses three flights and is invalid. With two flights, 0 → 2 → 3 costs 9, which beats the direct flight at 12."
  },
  "min-cost-to-connect-all-points": {
    "prompt": "Connect the points with minimum total Manhattan distance.",
    "sample": "points = [[0,0],[1,1],[4,1]]",
    "cue": "Keep adding the least expensive link from the current tree to a point outside it.",
    "walkthrough": "The first link costs 2 from [0,0] to [1,1]. The cheapest link to [4,1] then costs 3, for a total of 5."
  },
  "reconstruct-itinerary": {
    "prompt": "Use every ticket once to build the lexicographically first route from JFK.",
    "sample": "tickets = [[\"JFK\",\"BOS\"],[\"JFK\",\"ATL\"],[\"ATL\",\"JFK\"]]",
    "cue": "Explore outgoing tickets in lexical order and append airports when they run out of edges.",
    "walkthrough": "Take ATL first and return to JFK before taking the BOS ticket. Backtracking and reversing the airport list yields [\"JFK\",\"ATL\",\"JFK\",\"BOS\"]."
  },
  "climbing-stairs": {
    "prompt": "Count the ways to reach step n by taking one or two steps.",
    "sample": "n = 4",
    "cue": "Every climb to n ends with a move from n − 1 or n − 2.",
    "walkthrough": "Start with 1 and 2 ways for steps 1 and 2. Steps 3 and 4 then have 3 and 5 ways, so return 5."
  },
  "min-cost-climbing-stairs": {
    "prompt": "Find the cheapest way to reach the top, starting at step 0 or 1.",
    "sample": "cost = [3,9,2,4]",
    "cue": "For each landing, pay the cheaper total from one step back or two.",
    "walkthrough": "Start at step 0, then jump to step 2 and to the top. Paying 3 + 2 gives the minimum cost 5."
  },
  "house-robber": {
    "prompt": "Choose nonadjacent houses to maximize the cash collected.",
    "sample": "nums = [4,2,7,6]",
    "cue": "At each house, choose between skipping it and taking it with the best total two houses back.",
    "walkthrough": "The best prefix totals are 4, 4, 11, and 11. Taking houses 0 and 2 gives 4 + 7 = 11."
  },
  "house-robber-ii": {
    "prompt": "Maximize the cash collected when the first and last houses are neighbors.",
    "sample": "nums = [5,1,1,5]",
    "cue": "Solve two linear cases, one without the first house and one without the last.",
    "walkthrough": "The two 5s cannot both be chosen because they touch around the circle. Each linear case can pair one of them with a nonadjacent 1, giving 6."
  },
  "decode-ways": {
    "prompt": "Count the parses of the digit string into letter codes 1 through 26.",
    "sample": "s = \"1210\"",
    "cue": "A leading zero cannot stand alone, and a two-digit chunk must lie between 10 and 26.",
    "walkthrough": "The last two digits must be decoded as 10. The prefix \"12\" can split into 1 and 2 or stay as 12, giving 2 decodings."
  },
  "coin-change": {
    "prompt": "Find the fewest coins needed to make the amount.",
    "sample": "coins = [3,4,6], amount = 8",
    "cue": "For each amount, try every coin against a smaller reachable amount.",
    "walkthrough": "Taking 6 leaves a remainder of 2 that cannot be made. Two 4s make 8 and no single coin does, so the minimum is 2."
  },
  "maximum-product-subarray": {
    "prompt": "Find the largest product of a contiguous, nonempty slice.",
    "sample": "nums = [-3,2,-4,0,5]",
    "cue": "Keep both the highest and lowest products ending here because a negative can swap them.",
    "walkthrough": "The product −6 ending at 2 becomes 24 when multiplied by −4. Zero ends that run and the last 5 is smaller, so return 24."
  },
  "word-break": {
    "prompt": "Decide whether the string can be split into words from the dictionary.",
    "sample": "s = \"redbluejay\", words = [\"red\",\"blue\",\"bluejay\",\"jay\"]",
    "cue": "Mark a prefix reachable only when a dictionary word extends a previously reachable prefix.",
    "walkthrough": "\"red\" marks position 3 as reachable. Appending \"bluejay\" from there reaches the end, so return true."
  },
  "longest-increasing-subsequence": {
    "prompt": "Find how many elements can be kept in a strictly increasing subsequence.",
    "sample": "nums = [6,1,4,2,5,3]",
    "cue": "For each length, keep the smallest possible tail so later values have room to extend it.",
    "walkthrough": "The tails progress through [6], [1], [1,4], and [1,2]. After 5 and 3 they are [1,2,3], so the maximum length is 3."
  },
  "partition-equal-subset-sum": {
    "prompt": "Decide whether the numbers can be divided into two groups with equal sums.",
    "sample": "nums = [2,3,7,8]",
    "cue": "The whole sum must be even and a reachable subset must hit exactly half of it.",
    "walkthrough": "Half of 20 is 10. The subset [2,8] reaches 10, leaving [3,7] with the same sum, so return true."
  },
  "unique-paths": {
    "prompt": "Count the routes from the upper-left corner to the lower-right using only right and down moves.",
    "sample": "rows = 2, columns = 4",
    "cue": "Every interior cell receives routes from its top and left neighbors.",
    "walkthrough": "The top row has one route per cell. The second row builds up 1, 2, 3, and 4 routes, so return 4."
  },
  "longest-common-subsequence": {
    "prompt": "Find the length of the longest subsequence shared by both strings.",
    "sample": "first = \"cabd\", second = \"abdc\"",
    "cue": "On a match, extend the diagonal state. On a mismatch, skip one character from either side.",
    "walkthrough": "The two strings share \"abd\" in order. A four-letter match would require the whole strings to agree, so return 3."
  },
  "best-time-to-buy-and-sell-stock-with-cooldown": {
    "prompt": "Maximize stock profit when you must wait one day after selling before buying again.",
    "sample": "prices = [1,4,0,2,5]",
    "cue": "Track holding, just sold, and free to buy as separate states.",
    "walkthrough": "Buy at 1 and sell at 4, then cool down on the day priced 0. Buy at 2 and sell at 5 for another 3, yielding a maximum profit of 6."
  },
  "coin-change-ii": {
    "prompt": "Count the distinct coin combinations that make the amount.",
    "sample": "coins = [1,2,5], amount = 6",
    "cue": "Process one denomination before moving to the next so reordering the same coins does not create new combinations.",
    "walkthrough": "Without a 5, use zero through three coins of value 2 and fill the rest with 1s. The extra combination 5 + 1 gives 5 in total."
  },
  "target-sum": {
    "prompt": "Count sign assignments that turn the numbers into the target sum.",
    "sample": "nums = [2,1,1], target = 2",
    "cue": "At each position, branch on adding or subtracting and count how many ways reach each sum.",
    "walkthrough": "The 2 must be positive. The two 1s must cancel and either 1 can carry the minus sign, so there are 2 assignments."
  },
  "interleaving-string": {
    "prompt": "Check whether the target weaves together the two source strings without reordering either source.",
    "sample": "first = \"ab\", second = \"ac\", target = \"acab\"",
    "cue": "A state records how many characters have been consumed from each source.",
    "walkthrough": "Taking the first \"a\" from \"ab\" blocks the next \"c\". Take \"ac\" from the second source, then \"ab\" from the first, so return true."
  },
  "longest-increasing-path-in-a-matrix": {
    "prompt": "Find the length of the longest strictly increasing path using side-adjacent cells.",
    "sample": "matrix = [[8,3],[7,5]]",
    "cue": "Cache the best path beginning at each cell. Strict increases rule out cycles.",
    "walkthrough": "Start at 3, move down to 5, left to 7, and up to 8. This visits all four cells, so the maximum length is 4."
  },
  "distinct-subsequences": {
    "prompt": "Count how many ways to delete characters from the source to form the target.",
    "sample": "source = \"ababa\", target = \"aba\"",
    "cue": "Skip a source character, or use it when it matches the next required character.",
    "walkthrough": "The matching index triples are (0,1,2), (0,1,4), (0,3,4), and (2,3,4). The answer is 4."
  },
  "edit-distance": {
    "prompt": "Find the fewest single-character insertions, deletions, or replacements needed to transform the first word.",
    "sample": "first = \"cape\", second = \"cat\"",
    "cue": "Match equal characters at zero cost. Otherwise add one to the best neighboring edit state.",
    "walkthrough": "Keep \"ca\", replace \"p\" with \"t\", and delete \"e\". The length and the mismatch require two edits, so return 2."
  },
  "regular-expression-matching": {
    "prompt": "Decide whether the whole string matches a pattern with dot and star.",
    "sample": "s = \"bcc\", pattern = \"bc*\"",
    "cue": "A star can skip its preceding token or consume a matching character and stay on that token.",
    "walkthrough": "Match the initial \"b\", let \"c*\" consume both \"c\" characters, and then finish it with zero more. Both strings end together, so return true."
  },
  "longest-palindromic-substring": {
    "prompt": "Find a longest contiguous palindrome in the string.",
    "sample": "s = \"taxa\"",
    "cue": "Check odd and even centers and expand while the mirrored letters agree.",
    "walkthrough": "Centering on \"x\" matches the two \"a\" characters on either side. Expansion stops at the right edge, so the longest palindrome is \"axa\"."
  },
  "palindromic-substrings": {
    "prompt": "Count every palindromic substring, including repeated text at different positions.",
    "sample": "s = \"aabaa\"",
    "cue": "Each successful expansion around a character or gap contributes one substring.",
    "walkthrough": "There are five single letters, two occurrences of \"aa\", one \"aba\", and the whole \"aabaa\". The total is 9."
  },
  "burst-balloons": {
    "prompt": "Choose the burst order that earns the most coins.",
    "sample": "nums = [2,5,3]",
    "cue": "Pick the last balloon in each interval so its two neighbors are fixed.",
    "walkthrough": "Burst 5 first for 30, then 2 for 6, then 3 for 3. Comparing final balloons 2, 5, and 3 gives totals 38, 30, and 39, so return 39."
  },
  "best-time-to-buy-and-sell-stock": {
    "prompt": "Find the maximum profit from one buy followed by one sell.",
    "sample": "prices = [8,3,5,2,9]",
    "cue": "At each price, compare against the lowest price seen earlier.",
    "walkthrough": "The low drops from 3 to 2 before the final price of 9. Buying at 2 and selling at 9 yields the best profit of 7."
  },
  "maximum-subarray": {
    "prompt": "Find the maximum sum of a contiguous nonempty slice.",
    "sample": "nums = [-4,6,-2,3,-5]",
    "cue": "If the running sum becomes negative, starting fresh is better than carrying it forward.",
    "walkthrough": "Drop −4, then extend from 6 through −2 and 3, reaching 7. The final −5 reduces the sum, so the best is 7."
  },
  "jump-game": {
    "prompt": "Decide whether the final index is reachable using the jump lengths.",
    "sample": "nums = [2,1,0,1]",
    "cue": "Track the furthest reachable index and stop when the current index is beyond it.",
    "walkthrough": "Position 0 reaches index 2. Positions 1 and 2 cannot extend the reach, so index 3 is unreachable and the answer is false."
  },
  "jump-game-ii": {
    "prompt": "Find the fewest jumps required to reach the final index.",
    "sample": "nums = [2,3,1,2,1,1]",
    "cue": "Each jump opens a range of indices. Scan that range to learn how far the following jump can reach.",
    "walkthrough": "One jump reaches index 2 at best, and a second reaches at most index 4. Three suffice via 0 → 1 → 4 → 5, so return 3."
  },
  "gas-station": {
    "prompt": "Find a station from which one full lap can be driven with an empty starting tank.",
    "sample": "gas = [2,1,4], cost = [3,2,2]",
    "cue": "If starting somewhere runs the tank below zero, skip that entire failed stretch as a candidate.",
    "walkthrough": "Stations 0 and 1 each start with a deficit. Starting at 2 leaves 2 units after its leg, then the next legs use 1 each, so return 2."
  },
  "hand-of-straights": {
    "prompt": "Decide whether all cards can form groups of consecutive values of the given size.",
    "sample": "hand = [2,3,3,4,4,5], group size = 3",
    "cue": "The smallest unused card must begin a group, so spend a copy of each following value.",
    "walkthrough": "Start with 2 and remove [2,3,4]. The remaining cards form [3,4,5], so return true."
  },
  "merge-triplets-to-form-target-triplet": {
    "prompt": "Decide whether coordinatewise maximums of selected triplets can build the target.",
    "sample": "triplets = [[3,1,2],[2,4,1],[4,2,2]], target = [3,4,2]",
    "cue": "Discard any triplet that overshoots a target coordinate, then look for an exact match in each position.",
    "walkthrough": "Reject [4,2,2] because 4 overshoots the first position. Taking the maximum of the two remaining triplets gives [3,4,2], so return true."
  },
  "partition-labels": {
    "prompt": "Split the string into as many pieces as possible without sharing any letter between pieces.",
    "sample": "s = \"abacddce\"",
    "cue": "A piece cannot end before the last occurrence of any letter already in it.",
    "walkthrough": "The first \"a\" keeps the first part open through \"aba\". Then \"c\" keeps the next part open through \"cddc\", leaving \"e\", so return [3,4,1]."
  },
  "valid-parenthesis-string": {
    "prompt": "Decide whether the brackets balance when each star may act as an opening bracket, a closing bracket, or nothing.",
    "sample": "s = \"(*())\"",
    "cue": "Keep a lower and upper bound on how many opening brackets may still be unmatched.",
    "walkthrough": "The possible unmatched counts range from 0 to 1 at the end. Zero is attainable by treating the star as empty, leaving \"(())\", so return true."
  },
  "insert-interval": {
    "prompt": "Insert the new range into the sorted disjoint ranges and merge overlaps.",
    "sample": "intervals = [[1,2],[5,6],[9,11]], new = [2,9]",
    "cue": "Skip ranges entirely to the left and expand the inserted range across every range it touches.",
    "walkthrough": "The new range touches [1,2] and [9,11] and covers [5,6]. All four combine into [[1,11]]."
  },
  "merge-intervals": {
    "prompt": "Combine all overlapping ranges.",
    "sample": "intervals = [[2,5],[1,3],[7,8],[8,10]]",
    "cue": "Sort by start and merge while the next start is at most the current end.",
    "walkthrough": "After sorting, [1,3] meets [2,5], and [7,8] touches [8,10]. The merged ranges are [[1,5],[7,10]]."
  },
  "non-overlapping-intervals": {
    "prompt": "Find the fewest ranges to remove so none overlap.",
    "sample": "intervals = [[1,5],[2,3],[3,6],[6,8]]",
    "cue": "Keep the range that ends earliest so the remaining choices have the most room.",
    "walkthrough": "Keep [2,3], then [3,6], then [6,8]. Those ranges only touch at endpoints, so removing [1,5] is enough and the answer is 1."
  },
  "meeting-rooms": {
    "prompt": "Check whether all meetings can be attended without overlap.",
    "sample": "meetings = [[2,4],[4,6],[5,7]]",
    "cue": "After sorting by start, a meeting conflicts if it starts before the previous one ends.",
    "walkthrough": "The first two meet at time 4 without conflict. The third starts at 5 before the second ends at 6, so return false."
  },
  "meeting-rooms-ii": {
    "prompt": "Find the fewest rooms needed to host every meeting.",
    "sample": "meetings = [[2,6],[3,5],[5,8],[6,10]]",
    "cue": "Count active meetings and release a room before processing a start at the same time.",
    "walkthrough": "Two rooms are in use by time 3. The starts at 5 and 6 reuse rooms released at those times, so the peak is 2."
  },
  "minimum-interval-to-include-each-query": {
    "prompt": "For each query, find the length of the smallest inclusive range that contains it.",
    "sample": "intervals = [[1,5],[3,4],[6,8]], queries = [2,3,7,10]",
    "cue": "Process queries in order and keep candidate intervals in a heap ordered by inclusive length.",
    "walkthrough": "Query 2 fits [1,5] of length 5. Query 3 fits the shorter [3,4], query 7 fits [6,8], and query 10 fits none, giving [5,2,3,−1]."
  },
  "spiral-matrix": {
    "prompt": "Read the matrix clockwise from the upper-left corner in spiral order.",
    "sample": "matrix = [[1,2],[3,4],[5,6]]",
    "cue": "Shrink the boundaries after each side and check whether any rows or columns remain.",
    "walkthrough": "Read 1, 2 across the top, then 4, 6 down the right. The bottom gives 5 and the remaining left cell gives 3, so return [1,2,4,6,5,3]."
  },
  "set-matrix-zeroes": {
    "prompt": "Zero out every row and column that contains an original zero.",
    "sample": "matrix = [[1,2,0],[4,5,6],[7,8,9]]",
    "cue": "Record the zero rows and columns before overwriting anything, or new zeros will spread too far.",
    "walkthrough": "The only original zero marks the first row and third column. The result is [[0,0,0],[4,5,0],[7,8,0]]."
  },
  "rotate-image": {
    "prompt": "Rotate the square matrix 90 degrees clockwise in place.",
    "sample": "matrix = [[2,4],[6,8]]",
    "cue": "Transposing and then reversing each row sends a cell to its clockwise position.",
    "walkthrough": "Transpose to [[2,6],[4,8]] and reverse both rows. The final matrix is [[6,2],[8,4]]."
  },
  "happy-number": {
    "prompt": "Decide whether repeatedly summing squared digits reaches 1.",
    "sample": "n = 7",
    "cue": "A repeated intermediate number means the sequence has entered a cycle.",
    "walkthrough": "The digit-square sums give 7 → 49 → 97 → 130 → 10 → 1. The sequence reaches 1, so return true."
  },
  "plus-one": {
    "prompt": "Add one to a nonnegative integer stored as decimal digits.",
    "sample": "digits = [2,9,9]",
    "cue": "Process from the last digit until the carry disappears or passes the first digit.",
    "walkthrough": "Both trailing 9s turn into zeros and pass the carry left. The leading 2 becomes 3, giving [3,0,0]."
  },
  "powx-n": {
    "prompt": "Compute x raised to an integer power.",
    "sample": "x = 3, n = −3",
    "cue": "Invert the base for a negative exponent and use repeated squaring to halve the work.",
    "walkthrough": "Use base 1/3 with exponent 3. Multiply one copy of 1/3 by its square, giving 1/27."
  },
  "multiply-strings": {
    "prompt": "Multiply the decimal strings using their digits.",
    "sample": "first = \"24\", second = \"13\"",
    "cue": "Each digit pair contributes to a place-value slot, and any excess must carry into the next slot.",
    "walkthrough": "The partial products are 24 × 3 = 72 and 24 × 10 = 240. Carry as needed when adding them to return \"312\"."
  },
  "detect-squares": {
    "prompt": "Count axis-aligned squares that use the query point and three previously added points.",
    "sample": "add [1,1], [1,3], [3,1], then count [3,3]",
    "cue": "An opposite corner must have equal nonzero horizontal and vertical offsets, and multiplicities multiply.",
    "walkthrough": "Point [1,1] differs by 2 on both axes from the query. Both remaining corners exist once, so there is 1 square."
  },
  "single-number": {
    "prompt": "Find the only number that appears once when every other number appears twice.",
    "sample": "nums = [6,3,6,5,3]",
    "cue": "XOR cancels each equal pair and keeps the unpaired value.",
    "walkthrough": "The two 6s cancel and so do the two 3s. The remaining XOR value is 5."
  },
  "number-of-1-bits": {
    "prompt": "Count the set bits in the number's binary representation.",
    "sample": "n = 22",
    "cue": "Clearing the lowest set bit repeatedly gives one count per iteration.",
    "walkthrough": "22 is binary 10110. Clearing set bits gives 10100, then 10000, then 0, so the count is 3."
  },
  "counting-bits": {
    "prompt": "Report the set-bit count for every integer from 0 through n.",
    "sample": "n = 6",
    "cue": "The bits of i are those of i shifted right by one, plus i's least significant bit.",
    "walkthrough": "For example, 6 shifts to 3 and contributes no low bit. Applying that rule across 0 through 6 gives [0,1,1,2,1,2,2]."
  },
  "reverse-bits": {
    "prompt": "Reverse all 32 bits, including leading zeros.",
    "sample": "n = 10",
    "cue": "The bit at position i moves to position 31 − i.",
    "walkthrough": "10 has set bits at positions 1 and 3. They move to 30 and 28, so the result is 1,342,177,280."
  },
  "missing-number": {
    "prompt": "Find the missing value among the integers from zero through the array length.",
    "sample": "nums = [4,2,0,1]",
    "cue": "XOR all expected and observed values so each present number cancels.",
    "walkthrough": "Pair 0, 1, 2, and 4 with their copies from the full range. Only 3 is left, so return 3."
  },
  "sum-of-two-integers": {
    "prompt": "Add the integers without using the addition or subtraction operators.",
    "sample": "a = 6, b = 5",
    "cue": "XOR adds without carrying, and AND followed by a left shift finds the carry.",
    "walkthrough": "The first XOR gives binary 0011 and the carry is 1000. Combining them gives 1011 with no carry, so return 11."
  },
  "reverse-integer": {
    "prompt": "Reverse the decimal digits while checking that the result fits in a signed 32-bit integer.",
    "sample": "x = −420",
    "cue": "Pull digits from the end one at a time and check the accumulator before appending a digit.",
    "walkthrough": "Read 0, 2, and 4 from the magnitude, so the new magnitude is 24. Restoring the sign gives −24."
  }
};
