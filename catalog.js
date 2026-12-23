const patternProblems = [
  ["Hash map / set", [
    ["Contains Duplicate", "contains-duplicate", "Easy"],
    ["Valid Anagram", "valid-anagram", "Easy"],
    ["Two Sum", "two-sum", "Easy"],
    ["Group Anagrams", "group-anagrams", "Medium"],
    ["Valid Sudoku", "valid-sudoku", "Medium"],
    ["Longest Consecutive Sequence", "longest-consecutive-sequence", "Medium"],
    ["Copy List With Random Pointer", "copy-list-with-random-pointer", "Medium"],
  ]],
  ["Prefix and suffix", [
    ["Product of Array Except Self", "product-of-array-except-self", "Medium"],
  ]],
  ["String encoding", [
    ["Encode and Decode Strings", "encode-and-decode-strings", "Medium"],
  ]],
  ["Two pointers", [
    ["Valid Palindrome", "valid-palindrome", "Easy"],
    ["Two Sum II - Input Array Is Sorted", "two-sum-ii-input-array-is-sorted", "Medium"],
    ["3Sum", "3sum", "Medium"],
    ["Container With Most Water", "container-with-most-water", "Medium"],
    ["Trapping Rain Water", "trapping-rain-water", "Hard"],
  ]],
  ["Sliding window", [
    ["Longest Substring Without Repeating Characters", "longest-substring-without-repeating-characters", "Medium"],
    ["Longest Repeating Character Replacement", "longest-repeating-character-replacement", "Medium"],
    ["Permutation In String", "permutation-in-string", "Medium"],
    ["Minimum Window Substring", "minimum-window-substring", "Hard"],
  ]],
  ["Monotonic deque", [
    ["Sliding Window Maximum", "sliding-window-maximum", "Hard"],
  ]],
  ["Stack simulation", [
    ["Valid Parentheses", "valid-parentheses", "Easy"],
    ["Min Stack", "min-stack", "Medium"],
    ["Evaluate Reverse Polish Notation", "evaluate-reverse-polish-notation", "Medium"],
  ]],
  ["Monotonic stack", [
    ["Daily Temperatures", "daily-temperatures", "Medium"],
    ["Car Fleet", "car-fleet", "Medium"],
    ["Largest Rectangle In Histogram", "largest-rectangle-in-histogram", "Hard"],
  ]],
  ["Binary search", [
    ["Binary Search", "binary-search", "Easy"],
    ["Search a 2D Matrix", "search-a-2d-matrix", "Medium"],
    ["Koko Eating Bananas", "koko-eating-bananas", "Medium"],
    ["Find Minimum In Rotated Sorted Array", "find-minimum-in-rotated-sorted-array", "Medium"],
    ["Search In Rotated Sorted Array", "search-in-rotated-sorted-array", "Medium"],
    ["Median of Two Sorted Arrays", "median-of-two-sorted-arrays", "Hard"],
  ]],
  ["Ordered lookup", [
    ["Time Based Key-Value Store", "time-based-key-value-store", "Medium"],
  ]],
  ["Pointer rewiring", [
    ["Reverse Linked List", "reverse-linked-list", "Easy"],
    ["Merge Two Sorted Lists", "merge-two-sorted-lists", "Easy"],
    ["Reorder List", "reorder-list", "Medium"],
    ["Remove Nth Node From End of List", "remove-nth-node-from-end-of-list", "Medium"],
    ["Add Two Numbers", "add-two-numbers", "Medium"],
    ["Reverse Nodes In K-Group", "reverse-nodes-in-k-group", "Hard"],
  ]],
  ["Fast / slow pointers", [
    ["Linked List Cycle", "linked-list-cycle", "Easy"],
    ["Find The Duplicate Number", "find-the-duplicate-number", "Medium"],
  ]],
  ["Linked list design", [
    ["LRU Cache", "lru-cache", "Medium"],
  ]],
  ["Tree DFS", [
    ["Invert Binary Tree", "invert-binary-tree", "Easy"],
    ["Maximum Depth of Binary Tree", "maximum-depth-of-binary-tree", "Easy"],
    ["Diameter of Binary Tree", "diameter-of-binary-tree", "Easy"],
    ["Balanced Binary Tree", "balanced-binary-tree", "Easy"],
    ["Same Tree", "same-tree", "Easy"],
    ["Subtree of Another Tree", "subtree-of-another-tree", "Easy"],
    ["Lowest Common Ancestor of a Binary Search Tree", "lowest-common-ancestor-of-a-binary-search-tree", "Medium"],
    ["Count Good Nodes In Binary Tree", "count-good-nodes-in-binary-tree", "Medium"],
    ["Validate Binary Search Tree", "validate-binary-search-tree", "Medium"],
    ["Kth Smallest Element In a BST", "kth-smallest-element-in-a-bst", "Medium"],
    ["Construct Binary Tree From Preorder And Inorder Traversal", "construct-binary-tree-from-preorder-and-inorder-traversal", "Medium"],
    ["Binary Tree Maximum Path Sum", "binary-tree-maximum-path-sum", "Hard"],
    ["Serialize And Deserialize Binary Tree", "serialize-and-deserialize-binary-tree", "Hard"],
  ]],
  ["Tree BFS", [
    ["Binary Tree Level Order Traversal", "binary-tree-level-order-traversal", "Medium"],
    ["Binary Tree Right Side View", "binary-tree-right-side-view", "Medium"],
  ]],
  ["Trie", [
    ["Implement Trie Prefix Tree", "implement-trie-prefix-tree", "Medium"],
    ["Design Add And Search Words Data Structure", "design-add-and-search-words-data-structure", "Medium"],
    ["Word Search II", "word-search-ii", "Hard"],
  ]],
  ["Heap / priority queue", [
    ["Top K Frequent Elements", "top-k-frequent-elements", "Medium"],
    ["Merge K Sorted Lists", "merge-k-sorted-lists", "Hard"],
    ["Last Stone Weight", "last-stone-weight", "Easy"],
    ["K Closest Points to Origin", "k-closest-points-to-origin", "Medium"],
    ["Kth Largest Element In An Array", "kth-largest-element-in-an-array", "Medium"],
    ["Task Scheduler", "task-scheduler", "Medium"],
    ["Design Twitter", "design-twitter", "Medium"],
  ]],
  ["Streaming heap", [
    ["Kth Largest Element In a Stream", "kth-largest-element-in-a-stream", "Easy"],
    ["Find Median From Data Stream", "find-median-from-data-stream", "Hard"],
  ]],
  ["Backtracking", [
    ["Generate Parentheses", "generate-parentheses", "Medium"],
    ["Subsets", "subsets", "Medium"],
    ["Combination Sum", "combination-sum", "Medium"],
    ["Permutations", "permutations", "Medium"],
    ["Subsets II", "subsets-ii", "Medium"],
    ["Combination Sum II", "combination-sum-ii", "Medium"],
    ["Word Search", "word-search", "Medium"],
    ["Palindrome Partitioning", "palindrome-partitioning", "Medium"],
    ["Letter Combinations of a Phone Number", "letter-combinations-of-a-phone-number", "Medium"],
    ["N Queens", "n-queens", "Hard"],
  ]],
  ["Grid traversal", [
    ["Number of Islands", "number-of-islands", "Medium"],
    ["Max Area of Island", "max-area-of-island", "Medium"],
    ["Surrounded Regions", "surrounded-regions", "Medium"],
    ["Rotting Oranges", "rotting-oranges", "Medium"],
    ["Walls And Gates", "walls-and-gates", "Medium"],
  ]],
  ["Graph traversal", [
    ["Clone Graph", "clone-graph", "Medium"],
    ["Pacific Atlantic Water Flow", "pacific-atlantic-water-flow", "Medium"],
    ["Word Ladder", "word-ladder", "Hard"],
  ]],
  ["Topological sort", [
    ["Course Schedule", "course-schedule", "Medium"],
    ["Course Schedule II", "course-schedule-ii", "Medium"],
    ["Alien Dictionary", "alien-dictionary", "Hard"],
  ]],
  ["Union find", [
    ["Redundant Connection", "redundant-connection", "Medium"],
    ["Number of Connected Components In An Undirected Graph", "number-of-connected-components-in-an-undirected-graph", "Medium"],
    ["Graph Valid Tree", "graph-valid-tree", "Medium"],
  ]],
  ["Shortest path", [
    ["Network Delay Time", "network-delay-time", "Medium"],
    ["Swim In Rising Water", "swim-in-rising-water", "Hard"],
  ]],
  ["Bounded shortest path", [
    ["Cheapest Flights Within K Stops", "cheapest-flights-within-k-stops", "Medium"],
  ]],
  ["Minimum spanning tree", [
    ["Min Cost to Connect All Points", "min-cost-to-connect-all-points", "Medium"],
  ]],
  ["Eulerian path", [
    ["Reconstruct Itinerary", "reconstruct-itinerary", "Hard"],
  ]],
  ["1-D dynamic programming", [
    ["Climbing Stairs", "climbing-stairs", "Easy"],
    ["Min Cost Climbing Stairs", "min-cost-climbing-stairs", "Easy"],
    ["House Robber", "house-robber", "Medium"],
    ["House Robber II", "house-robber-ii", "Medium"],
    ["Decode Ways", "decode-ways", "Medium"],
    ["Coin Change", "coin-change", "Medium"],
    ["Maximum Product Subarray", "maximum-product-subarray", "Medium"],
    ["Word Break", "word-break", "Medium"],
    ["Longest Increasing Subsequence", "longest-increasing-subsequence", "Medium"],
    ["Partition Equal Subset Sum", "partition-equal-subset-sum", "Medium"],
  ]],
  ["2-D dynamic programming", [
    ["Unique Paths", "unique-paths", "Medium"],
    ["Longest Common Subsequence", "longest-common-subsequence", "Medium"],
    ["Best Time to Buy And Sell Stock With Cooldown", "best-time-to-buy-and-sell-stock-with-cooldown", "Medium"],
    ["Coin Change II", "coin-change-ii", "Medium"],
    ["Target Sum", "target-sum", "Medium"],
    ["Interleaving String", "interleaving-string", "Medium"],
    ["Longest Increasing Path In a Matrix", "longest-increasing-path-in-a-matrix", "Hard"],
    ["Distinct Subsequences", "distinct-subsequences", "Hard"],
    ["Edit Distance", "edit-distance", "Medium"],
    ["Regular Expression Matching", "regular-expression-matching", "Hard"],
  ]],
  ["Expand around center", [
    ["Longest Palindromic Substring", "longest-palindromic-substring", "Medium"],
    ["Palindromic Substrings", "palindromic-substrings", "Medium"],
  ]],
  ["Interval DP", [
    ["Burst Balloons", "burst-balloons", "Hard"],
  ]],
  ["Greedy choice", [
    ["Best Time to Buy And Sell Stock", "best-time-to-buy-and-sell-stock", "Easy"],
    ["Maximum Subarray", "maximum-subarray", "Medium"],
    ["Jump Game", "jump-game", "Medium"],
    ["Jump Game II", "jump-game-ii", "Medium"],
    ["Gas Station", "gas-station", "Medium"],
    ["Hand of Straights", "hand-of-straights", "Medium"],
    ["Merge Triplets to Form Target Triplet", "merge-triplets-to-form-target-triplet", "Medium"],
    ["Partition Labels", "partition-labels", "Medium"],
    ["Valid Parenthesis String", "valid-parenthesis-string", "Medium"],
  ]],
  ["Interval merge", [
    ["Insert Interval", "insert-interval", "Medium"],
    ["Merge Intervals", "merge-intervals", "Medium"],
    ["Non Overlapping Intervals", "non-overlapping-intervals", "Medium"],
    ["Meeting Rooms", "meeting-rooms", "Easy"],
  ]],
  ["Sweep line", [
    ["Meeting Rooms II", "meeting-rooms-ii", "Medium"],
    ["Minimum Interval to Include Each Query", "minimum-interval-to-include-each-query", "Hard"],
  ]],
  ["Matrix traversal", [
    ["Spiral Matrix", "spiral-matrix", "Medium"],
    ["Set Matrix Zeroes", "set-matrix-zeroes", "Medium"],
  ]],
  ["Math / geometry", [
    ["Rotate Image", "rotate-image", "Medium"],
    ["Happy Number", "happy-number", "Easy"],
    ["Plus One", "plus-one", "Easy"],
    ["Pow(x, n)", "powx-n", "Medium"],
    ["Multiply Strings", "multiply-strings", "Medium"],
    ["Detect Squares", "detect-squares", "Medium"],
  ]],
  ["Bit tricks", [
    ["Single Number", "single-number", "Easy"],
    ["Number of 1 Bits", "number-of-1-bits", "Easy"],
    ["Counting Bits", "counting-bits", "Easy"],
    ["Reverse Bits", "reverse-bits", "Easy"],
    ["Missing Number", "missing-number", "Easy"],
    ["Sum of Two Integers", "sum-of-two-integers", "Medium"],
    ["Reverse Integer", "reverse-integer", "Medium"],
  ]],
];

const problems = patternProblems.flatMap(([pattern, entries]) =>
  entries.map(([title, slug, difficulty]) => ({
    title,
    pattern,
    difficulty,
    url: `https://leetcode.com/problems/${slug}/`,
  })),
);

const patternGuide = {
  "Hash map / set": {
    clue: "Membership, counts, a matching partner, or a lookup from an old object to a new one.",
    idea: "Store the thing you need to find quickly. For Two Sum, check for the complement before inserting the current index so you cannot pair an element with itself.",
    go: `indexByValue := make(map[int]int)
for i, x := range nums {
    if j, ok := indexByValue[target-x]; ok {
        return []int{j, i}
    }
    indexByValue[x] = i
}`,
  },
  "Prefix and suffix": {
    clue: "Every output combines everything before and everything after its position.",
    idea: "Write the prefix result first, then sweep backward and multiply by the suffix result. Both values exclude the current element.",
    go: `left, right := 1, 1
for i, x := range nums {
    out[i] = left
    left *= x
}
for i := len(nums) - 1; i >= 0; i-- {
    out[i] *= right
    right *= nums[i]
}`,
  },
  "String encoding": {
    clue: "Round-trip a list of strings, including empty strings and embedded delimiters.",
    idea: "Write the byte length before each string. The decoder reads the length up to the delimiter, then takes exactly that many bytes before looking for another header.",
    go: `var encoded strings.Builder
for _, s := range strs {
    fmt.Fprintf(&encoded, "%d#", len(s))
    encoded.WriteString(s)
}`,
  },
  "Two pointers": {
    clue: "Two positions move toward each other, and one choice safely rules out a group of candidates.",
    idea: "Say exactly what you discard when a pointer moves. In a sorted pair-sum search, a sum that is too small rules out the left value with every remaining partner.",
    go: `for l, r := 0, len(nums)-1; l < r; {
    sum := nums[l] + nums[r]
    if sum == target { return []int{l + 1, r + 1} }
    if sum < target { l++ } else { r-- }
}`,
  },
  "Sliding window": {
    clue: "A substring or subarray is contiguous, and the constraint can be updated at either end.",
    idea: "Add the next element as the right edge moves. For a longest-valid window, remove from the left until the window is valid again. For a shortest-covering window, shrink while it stays valid.",
    go: `left, best := 0, 0
for right, value := range nums {
    add(value)
    for invalid() {
        remove(nums[left])
        left++
    }
    best = max(best, right-left+1)
}`,
  },
  "Monotonic deque": {
    clue: "You need the maximum of every fixed-length window, including after the old maximum leaves.",
    idea: "Keep indices in descending value order. A newer, larger value makes smaller values behind it useless. Remove expired indices from the front.",
    go: `for i, x := range nums {
    if len(q) > 0 && q[0] <= i-k {
        q = q[1:]
    }
    for len(q) > 0 && nums[q[len(q)-1]] <= x {
        q = q[:len(q)-1]
    }
    q = append(q, i)
    if i >= k-1 { result = append(result, nums[q[0]]) }
}`,
  },
  "Stack simulation": {
    clue: "The last unfinished item is the first one you need to finish.",
    idea: "Use a slice for last in, first out. For parentheses, put each expected closing character on the stack and match the top on every close. For a minimum stack, keep the minimum so far beside each value.",
    go: `for _, token := range s {
    if expected, open := closes[token]; open {
        stack = append(stack, expected)
    } else {
        if len(stack) == 0 || stack[len(stack)-1] != token { return false }
        stack = stack[:len(stack)-1]
    }
}
return len(stack) == 0`,
  },
  "Monotonic stack": {
    clue: "A value to the right settles earlier candidates, or a new candidate dominates earlier ones.",
    idea: "Keep the candidates ordered. For Daily Temperatures, store unresolved indices with nonincreasing temperatures. A warmer day resolves the indices you pop.",
    go: `for i, temp := range temperatures {
    for len(stack) > 0 && temperatures[stack[len(stack)-1]] < temp {
        j := stack[len(stack)-1]
        stack = stack[:len(stack)-1]
        waits[j] = i - j
    }
    stack = append(stack, i)
}`,
  },
  "Binary search": {
    clue: "A decision at the midpoint lets you discard half the range.",
    idea: "For a boundary search, define a predicate that is false before the answer and true from the answer onward. Check the final index because there may be no true value.",
    go: `i := sort.Search(len(nums), func(i int) bool {
    return nums[i] >= target
})
if i < len(nums) && nums[i] == target {
    return i
}
return -1`,
  },
  "Ordered lookup": {
    clue: "Find the latest value for a key at or before a requested time.",
    idea: "Store each key's events in timestamp order. Search for the first timestamp strictly greater than the query. The entry just before it is the one you need.",
    go: `history := historyByKey[key]
i := sort.Search(len(history), func(i int) bool {
    return history[i].time > timestamp
})
if i == 0 { return "" }
return history[i-1].value`,
  },
  "Pointer rewiring": {
    clue: "The nodes stay the same, and their next pointers change.",
    idea: "Save a link before you overwrite it. Reverse Linked List keeps the next node, points the current node backward, then advances both pointers.",
    go: `var prev *ListNode
for node := head; node != nil; {
    next := node.Next
    node.Next = prev
    prev, node = node, next
}
return prev`,
  },
  "Fast / slow pointers": {
    clue: "A stream of next pointers can loop, or you need to create a known gap between two positions.",
    idea: "Move one pointer twice as fast. If the pointers meet after moving, there is a cycle. For Find the Duplicate Number, the array values are the next pointers.",
    go: `slow, fast := head, head
for fast != nil && fast.Next != nil {
    slow = slow.Next
    fast = fast.Next.Next
    if slow == fast { return true }
}
return false`,
  },
  "Linked list design": {
    clue: "Both lookup by key and moving an item to the front need to be constant time.",
    idea: "Use a map for direct lookup and a doubly linked list for recency. Move touched entries to the front. Evict the last entry and delete its key from the map.",
    go: `if entry := byKey[key]; entry != nil {
    recency.MoveToFront(entry)
    return entry.Value.(item).value
}
return -1`,
  },
  "Tree DFS": {
    clue: "The answer depends on a path, a subtree, or a result you can combine from two children.",
    idea: "Write down what each recursive call returns before coding. For tree depth, each child returns a depth and the parent returns one plus the larger depth.",
    go: `var depth func(*TreeNode) int
depth = func(node *TreeNode) int {
    if node == nil { return 0 }
    return 1 + max(depth(node.Left), depth(node.Right))
}`,
  },
  "Tree BFS": {
    clue: "You need tree levels, or the rightmost or leftmost node at each depth.",
    idea: "Snapshot the queue length for the current level. Append children to the end and process them on the next level.",
    go: `for len(q) > 0 {
    width := len(q)
    for _, node := range q[:width] {
        visit(node)
        if node.Left != nil { q = append(q, node.Left) }
        if node.Right != nil { q = append(q, node.Right) }
    }
    q = q[width:]
}`,
  },
  "Trie": {
    clue: "Words share prefixes, or you repeatedly need to know whether a partial word can continue.",
    idea: "Walk one character per edge. Mark the last node of each word. A prefix match succeeds even if the node is not yet the end of a word.",
    go: `node := root
for i := 0; i < len(word); i++ {
    c := word[i] - 'a' // lowercase ASCII
    if node.next[c] == nil { node.next[c] = &TrieNode{} }
    node = node.next[c]
}
node.end = true`,
  },
  "Heap / priority queue": {
    clue: "You repeatedly need the minimum or maximum of a changing set of candidates.",
    idea: "Order the heap by the next thing you need. For K closest points, a max heap keeps the worst of the current K at the top, where you can remove it.",
    go: `for _, point := range points {
    heap.Push(&best, point) // Less ranks farther points first
    if best.Len() > k {
        heap.Pop(&best)
    }
}`,
  },
  "Streaming heap": {
    clue: "Each new value changes a running rank or median.",
    idea: "For Kth Largest, keep the K largest values in a min heap. For the median, use a max heap for the lower half and a min heap for the upper half. Maintain the size and order rules after each insert.",
    go: `heap.Push(&largest, value) // min heap
if largest.Len() > k {
    heap.Pop(&largest)
}
return largest[0]`,
  },
  "Backtracking": {
    clue: "List all valid choices, paths, combinations, or arrangements.",
    idea: "Pick a choice, recurse, then undo it. Prune impossible branches early. Copy the path when saving it in Go because its backing array will be reused.",
    go: `for i := start; i < len(nums); i++ {
    path = append(path, nums[i])
    result = append(result, append([]int(nil), path...))
    visit(i + 1)
    path = path[:len(path)-1]
}`,
  },
  "Grid traversal": {
    clue: "A grid cell can reach its neighboring cells, often with boundaries or obstacles.",
    idea: "Treat cells as graph nodes. Check bounds and mark each new cell before adding it to the queue. For the earliest spread time, put all starting cells into the queue together.",
    go: `directions := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
for _, d := range directions {
    nr, nc := row+d[0], col+d[1]
    if nr < 0 || nr >= rows || nc < 0 || nc >= cols { continue }
    if !seen[nr][nc] && passable(nr, nc) {
        seen[nr][nc] = true
        q = append(q, [2]int{nr, nc})
    }
}`,
  },
  "Graph traversal": {
    clue: "States or nodes have neighbors, and you need to visit everything reachable or find a route with fewest steps.",
    idea: "Use a queue for shortest routes with equal edge costs. Mark each node when you enqueue it. For graph cloning, the original-to-copy map also tracks what you have visited.",
    go: `q := []int{start}
seen := map[int]bool{start: true}
for head := 0; head < len(q); head++ {
    for _, next := range adj[q[head]] {
        if !seen[next] {
            seen[next] = true
            q = append(q, next)
        }
    }
}`,
  },
  "Topological sort": {
    clue: "Items must be completed before their dependents.",
    idea: "Count each node's incoming edges. Take nodes that have no unfinished prerequisites and subtract their outgoing edges. Check whether every node was processed to detect a cycle.",
    go: `for head := 0; head < len(q); head++ {
    for _, next := range adj[q[head]] {
        indegree[next]--
        if indegree[next] == 0 {
            q = append(q, next)
        }
    }
}`,
  },
  "Union find": {
    clue: "Edges connect components. You need to tell whether two endpoints were already connected.",
    idea: "Find each component's representative. If two roots are the same, the edge is redundant. Otherwise link the roots. Path compression and union by size keep later operations fast.",
    go: `a, b = find(a), find(b)
if a == b { return false }
if size[a] < size[b] { a, b = b, a }
parent[b] = a
size[a] += size[b]
return true`,
  },
  "Shortest path": {
    clue: "Each path has a cost. A cheaper partial path should be explored first.",
    idea: "Use a min heap for the cheapest frontier. Skip stale entries and update a neighbor when you find a cheaper path. With nonnegative weights, adding one edge cannot make a path cheaper. Swim in Rising Water uses max instead of addition for its path cost.",
    go: `if current.cost != dist[current.node] { continue }
for _, edge := range adj[current.node] {
    cost := current.cost + edge.weight
    if cost < dist[edge.to] {
        dist[edge.to] = cost
        heap.Push(&frontier, state{edge.to, cost})
    }
}`,
  },
  "Bounded shortest path": {
    clue: "The cheapest path must use at most a fixed number of edges.",
    idea: "Use one round of relaxations per edge allowed. Read from the previous round and write into a copy so a single round cannot chain through two edges.",
    go: `for hop := 0; hop <= k; hop++ { // k stops means k+1 edges
    next := append([]int(nil), dist...)
    for _, edge := range flights {
        from, to, price := edge[0], edge[1], edge[2]
        if dist[from] != inf {
            next[to] = min(next[to], dist[from]+price)
        }
    }
    dist = next
}`,
  },
  "Minimum spanning tree": {
    clue: "Connect every point at minimum total cost, without needing a particular path between two points.",
    idea: "Grow a tree using its cheapest outgoing edge. For a complete graph, Prim's algorithm can keep one best connection cost per unused point.",
    go: `used[next] = true
total += best[next]
for point := range points {
    if !used[point] {
        best[point] = min(best[point], distance(next, point))
    }
}`,
  },
  "Eulerian path": {
    clue: "Use every edge exactly once, even when you revisit a node.",
    idea: "Consume each outgoing edge, then append the node when it has no remaining edges. Reverse the result. To get the smallest itinerary, consume the smallest destination first.",
    go: `var visit func(string)
visit = func(airport string) {
    for len(adj[airport]) > 0 {
        next := adj[airport][0] // adjacency sorted ascending
        adj[airport] = adj[airport][1:]
        visit(next)
    }
    route = append(route, airport)
}
visit("JFK")
slices.Reverse(route)`,
  },
  "1-D dynamic programming": {
    clue: "The best answer or count at one index can reuse answers at smaller indices.",
    idea: "Define a state, its smallest cases, and what the last choice does. For House Robber, choosing the current house adds its value to the best result two houses back.",
    go: `twoBack, last := 0, 0
for _, house := range nums {
    twoBack, last = last, max(last, twoBack+house)
}
return last`,
  },
  "2-D dynamic programming": {
    clue: "Two positions, two ranges of choices, or grid coordinates describe the state.",
    idea: "Say what each axis means and fill states after their dependencies. For Longest Common Subsequence, equal characters extend the diagonal answer. Otherwise take the better result from dropping either last character.",
    go: `for i := 1; i <= len(a); i++ {
    for j := 1; j <= len(b); j++ {
        if a[i-1] == b[j-1] {
            dp[i][j] = 1 + dp[i-1][j-1]
        } else {
            dp[i][j] = max(dp[i-1][j], dp[i][j-1])
        }
    }
}`,
  },
  "Expand around center": {
    clue: "You want contiguous palindromes and can check matching characters on both sides.",
    idea: "Try both center types at each character: a single character and the gap after it. Expand while the two characters match.",
    go: `for center := range s { // ASCII
    for gap := 0; gap <= 1; gap++ {
        l, r := center, center+gap
        for l >= 0 && r < len(s) && s[l] == s[r] {
            record(l, r)
            l--
            r++
        }
    }
}`,
  },
  "Interval DP": {
    clue: "A choice inside a range splits it into two smaller ranges.",
    idea: "Ask which action happens last. In Burst Balloons, choosing the last balloon fixes its neighbors. Combine the best results of the left and right ranges.",
    go: `for width := 2; width < len(a); width++ {
    for l := 0; l+width < len(a); l++ {
        r := l + width
        for i := l + 1; i < r; i++ {
            points := a[l]*a[i]*a[r] + dp[l][i] + dp[i][r]
            dp[l][r] = max(dp[l][r], points)
        }
    }
}`,
  },
  "Greedy choice": {
    clue: "A small summary or a safe local decision can replace exploring all choices.",
    idea: "Explain why discarded choices cannot improve the result. In Jump Game, a farther reachable position covers every position reachable by a shorter jump.",
    go: `farthest := 0
for i, jump := range nums {
    if i > farthest { return false }
    farthest = max(farthest, i+jump)
}
return true`,
  },
  "Interval merge": {
    clue: "Ranges need merging, insertion, or an overlap decision.",
    idea: "Sort by start. For merging, extend the active end while the next start is inside. For maximum nonoverlapping selection, an earlier end leaves at least as much room for future intervals.",
    go: `sort.Slice(intervals, func(i, j int) bool {
    return intervals[i][0] < intervals[j][0]
})
for _, interval := range intervals {
    last := len(merged) - 1
    if last < 0 || interval[0] > merged[last][1] {
        merged = append(merged, interval)
    } else {
        merged[last][1] = max(merged[last][1], interval[1])
    }
}`,
  },
  "Sweep line": {
    clue: "Process starts, ends, or query points in order and track currently active intervals.",
    idea: "For Meeting Rooms II, count active meetings and process an end before a start at the same time. For smallest intervals covering queries, keep started intervals in a min heap by size and discard expired entries from the top.",
    go: `sort.Slice(events, func(i, j int) bool {
    if events[i].time != events[j].time {
        return events[i].time < events[j].time
    }
    return events[i].delta < events[j].delta
})
for _, event := range events {
    active += event.delta // end: -1, start: +1
    best = max(best, active)
}`,
  },
  "Matrix traversal": {
    clue: "The rule depends on a cell's row, column, shape, or boundary.",
    idea: "Keep a row and column convention. For spiral order, record an edge and shrink its boundary. Check the remaining height and width before touching another edge.",
    go: `for top <= bottom && left <= right {
    for col := left; col <= right; col++ {
        result = append(result, grid[top][col])
    }
    top++
    // Visit the other edges and shrink their bounds.
}`,
  },
  "Math / geometry": {
    clue: "A number representation or a geometric relation can reduce the search.",
    idea: "Write the property you want to preserve. For exponentiation, an even exponent can be halved if you square the base. For point queries, use coordinate differences to locate candidates.",
    go: `for n > 0 {
    if n%2 == 1 { result *= x }
    x *= x
    n /= 2
}`,
  },
  "Bit tricks": {
    clue: "Individual bits carry information, or equal values should cancel in pairs.",
    idea: "XOR cancels duplicates because x XOR x is zero. For set-bit counts, n & (n-1) removes the least significant set bit.",
    go: `count := 0
for n != 0 {
    n &= n - 1
    count++
}`,
  },
};

const patternExamples = {
  "Hash map / set": "Look for a pair that adds to 9 in [4, 2, 5]. At 4, its partner 5 isn’t in the map, so store 4. At 5, its partner 4 is already there.",
  "Prefix and suffix": "In [2, 4, 6], the product excluding the middle value is 2 × 6 = 12. The forward pass writes 2 at that position, and the backward pass multiplies it by 6.",
  "String encoding": "Encode [“a#b”, “”] as 3#a#b0#. The decoder reads 3, takes the next three bytes as data, then reads 0 for the empty string.",
  "Two pointers": "Find a pair that adds to 14 in [1, 4, 6, 10]. The largest partner for 1 gives only 11, so discard 1 and advance the left pointer to 4. Now 4 + 10 = 14.",
  "Sliding window": "In “abca”, the window “abc” is valid for a no-repeat rule. Adding the last “a” breaks the rule. Drop the first “a” to restore the valid window “bca”.",
  "Monotonic deque": "For size-three windows in [4, 2, 3, 1], adding 3 removes 2 from the back because 3 is larger and stays longer. The first maximum is 4. When its index expires, 3 becomes the maximum.",
  "Stack simulation": "Read “([])”. Push “)” for the opening parenthesis, then push “]” for the opening bracket. The next two characters pop “]” and then “)”, leaving the stack empty.",
  "Monotonic stack": "With readings [62, 60, 65], the first two indices are waiting for a warmer reading. At 65, pop both. The reading 60 waited one step, and 62 waited two.",
  "Binary search": "Find the first value at least 7 in [2, 5, 8, 12]. Since 8 qualifies, keep it as a candidate and look left. Now 5 rules out everything at or before it, so 8 is the first match.",
  "Ordered lookup": "A key has “red” at time 2, “blue” at time 6, and “green” at time 9. For a query at time 8, find 9 as the first later timestamp, then step back to “blue”.",
  "Pointer rewiring": "In A → B → C, save B before setting A’s next pointer to nil. Then save C before setting B’s next pointer to A. The saved link keeps the unprocessed part reachable.",
  "Fast / slow pointers": "In A → B → C → B, both pointers start at A. After one move the slow pointer is at B and the fast pointer is at C. After the next move they meet at C.",
  "Linked list design": "In a two-item cache, insert A and then B. Looking up A through the map lets you move its list node to the front. Inserting C now evicts B, the least recently used key.",
  "Tree DFS": "A node has a left subtree of depth 2 and a right subtree of depth 1. After both recursive calls return, its own depth is 1 + max(2, 1) = 3.",
  "Tree BFS": "A has children B and C, and B has a child D. After visiting A, the next level starts with two queued nodes. Visit B and C in that round even though B has added D to the queue.",
  "Trie": "Insert “cap” and “can”. Both share the edges for “c” and “a”, then split at “p” and “n”. A lookup for the prefix “ca” succeeds even though “ca” isn’t a stored word.",
  "Heap / priority queue": "A queue holds jobs due at 9, 3, and 7. A min heap puts 3 at the top. When a job due at 2 arrives, the top becomes 2 without sorting all four jobs.",
  "Streaming heap": "After seeing 2 and 8, the lower and upper heaps each hold one value, so the median is 5. When 6 arrives, move it from the upper heap to the lower heap to restore the size rule. The lower heap now has the extra value and its top, 6, is the median.",
  "Backtracking": "Choose two letters from [a, b, c]. Start with a, choose b, and save [a, b]. Undo the choice of b before choosing c, giving [a, c] from the same starting state.",
  "Grid traversal": "From the top-left cell of a 2 × 2 grid, the cell to the right is blocked. Mark the cell below as seen when you enqueue it. Its right neighbor can still be reached by going down and then right.",
  "Graph traversal": "A reaches B and C, and each can reach D. BFS marks D when it first adds D to the queue from B. When visiting C, skip D because it’s already queued.",
  "Topological sort": "A and B must both finish before C. Start with A and B ready. Processing A reduces C’s unfinished prerequisites from 2 to 1, and processing B reduces it to 0, so C is ready.",
  "Union find": "Join A with B, then B with C. All three now have the same representative. The edge A–C is redundant because both endpoints are already in one component.",
  "Shortest path": "A can reach C for cost 9 or B for cost 2. Explore B first, since it is the cheaper frontier. The edge from B to C costs 3, so update C’s best known cost to 5.",
  "Bounded shortest path": "A → C costs 9, while A → B costs 2 and B → C costs 3. After one round, C’s best cost is still 9 using one edge. A second round can use the first round’s cost to B and lower C’s cost to 5.",
  "Minimum spanning tree": "Points at 0, 2, and 3 lie on a line. Starting from 0, connect to 2 for cost 2. Then connect 3 to the growing tree through 2 for cost 1, giving a total of 3.",
  "Eulerian path": "The directed edges are A → B, A → C, and C → A. Taking A → B first reaches a dead end, so record B as a finished node. Continuing with the remaining edges and reversing the finish order gives A → C → A → B.",
  "1-D dynamic programming": "If you can take steps of size 1 or 2, there is one way to reach step 1 and two ways to reach step 2. Every route to step 3 ends with a step from 1 or 2, so add those counts to get 3.",
  "2-D dynamic programming": "For the common subsequence of “ax” and “ab”, matching the first “a” gives a score of 1. At the cell for both full strings, “x” and “b” differ, so take the larger score from dropping either last letter. Both options give 1.",
  "Expand around center": "In “baab”, start at the gap between the two “a” characters. They match, so expand once more. The two “b” characters match as well, giving “baab”.",
  "Interval DP": "Merge adjacent piles [2, 3, 4] at a cost equal to each merged pile’s size. Merging [2, 3] first costs 5 + 9 = 14. Merging [3, 4] first costs 7 + 9 = 16, so keep 14 for the whole interval.",
  "Greedy choice": "With jump lengths [2, 1, 0, 3], index 0 makes index 2 the farthest reachable. Neither of the next two indices can extend that boundary. Stop when the scan reaches index 3, which is outside it.",
  "Interval merge": "For the sorted closed intervals [1, 4], [3, 5], and [7, 8], the second starts before the active end of 4. Extend the active interval to [1, 5]. The last starts too late to overlap, so emit it separately.",
  "Sweep line": "One booking occupies [1, 3) and another starts at 3. At time 3, subtract the ending booking before adding the new one. Active bookings go from 1 to 0 to 1, so one room suffices.",
  "Matrix traversal": "Spiral through the rows [1, 2, 3] and [4, 5, 6]. Take 1, 2, 3 across the top, then 6 down the right. The remaining bottom edge reads 5, 4, and no rows are left.",
  "Math / geometry": "To compute 3⁵, take one factor of 3 and square the base to get 3 × 9². Square 9 and halve the remaining exponent to get 3 × 81 = 243.",
  "Bit tricks": "Binary 1010 has two set bits. Applying n & (n − 1) produces 1000, and applying it again produces 0. One set bit disappeared per operation.",
};

