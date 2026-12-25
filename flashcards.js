const flashcardDetails = {
  "contains-duplicate": {
    "prompt": "Decide whether any number appears more than once.",
    "sample": "[8, 3, 5, 3]",
    "cue": "Test membership before adding each number to the set.",
    "walkthrough": "After adding 8, 3, and 5, the final 3 is already present. Return true.",
    "idea": "Check a hash set before inserting each integer. Finding it there proves it appeared earlier. O(n) expected time and O(n) space.",
    "go": `func containsDuplicate(nums []int) bool {
	seen := make(map[int]struct{}, len(nums))
	for _, num := range nums {
		if _, exists := seen[num]; exists {
			return true
		}
		seen[num] = struct{}{}
	}
	return false
}`
  },
  "valid-anagram": {
    "prompt": "Decide whether two strings have exactly the same character counts.",
    "sample": "s = \"spent\", t = \"pents\"",
    "cue": "Matching length is only the first check. Every character count must cancel.",
    "walkthrough": "Count the letters in \"spent\", then subtract the letters in \"pents\". Every count reaches zero, so return true.",
    "idea": "The inputs use lowercase English letters. Count the letters of one string and subtract the corresponding letters of the other. Equal lengths and zero counts characterize anagrams. O(n) time and O(1) extra space.",
    "go": `func isAnagram(s, t string) bool {
	if len(s) != len(t) {
		return false
	}
	var counts [26]int
	for i := 0; i < len(s); i++ {
		counts[s[i]-'a']++
		counts[t[i]-'a']--
	}
	return counts == [26]int{}
}`
  },
  "two-sum": {
    "prompt": "Find the zero-based indices of two different entries that add to the target.",
    "sample": "nums = [6, 4, 9, 2], target = 11",
    "cue": "Check the needed partner before storing the current number.",
    "walkthrough": "When 2 appears at index 3, the needed value 9 is already stored at index 2. Return [2, 3].",
    "idea": "At each index, look for target minus the current value among earlier indices, then store the current value. Looking up first keeps the indices distinct when a value equals its own complement. O(n) expected time and O(n) space.",
    "go": `func twoSum(nums []int, target int) []int {
	indices := make(map[int]int, len(nums))
	for i, num := range nums {
		if earlier, exists := indices[target-num]; exists {
			return []int{earlier, i}
		}
		indices[num] = i
	}
	return nil
}`
  },
  "group-anagrams": {
    "prompt": "Group words that can be rearranged into one another.",
    "sample": "[\"stale\", \"tales\", \"sleet\"]",
    "cue": "A sorted word gives all its rearrangements the same key.",
    "walkthrough": "Both \"stale\" and \"tales\" have key \"aelst\", while \"sleet\" has key \"eelst\". Return [[\"stale\", \"tales\"], [\"sleet\"]] in any group order.",
    "idea": "Sort the bytes of each lowercase word to form a canonical key, then append the original word to that key's group. For n words of maximum length k, O(n(1 + k log(k + 1))) time and O(n(k + 1)) space including the groups.",
    "go": `import "slices"

func groupAnagrams(strs []string) [][]string {
	groups := make(map[string][]string)
	for _, word := range strs {
		letters := []byte(word)
		slices.Sort(letters)
		key := string(letters)
		groups[key] = append(groups[key], word)
	}
	result := make([][]string, 0, len(groups))
	for _, group := range groups {
		result = append(result, group)
	}
	return result
}`
  },
  "valid-sudoku": {
    "prompt": "Check for repeated digits in any filled row, column, or 3 × 3 box.",
    "sample": "A 9 × 9 board has 4 at row 1, col 2 and row 3, col 3. All other cells are empty.",
    "cue": "Each digit belongs to three sets. Compute its box with integer-divided row and column indices.",
    "walkthrough": "The two 4s share neither row nor column. They share the upper-left box, so return false.",
    "idea": "Use one bit mask per row, column, and box. Every filled cell must add a fresh digit to all three. The 9 × 9 board uses a fixed 81 checks and constant space.",
    "go": `func isValidSudoku(board [][]byte) bool {
	var rows, columns, boxes [9]uint16
	for row := range board {
		for col, digit := range board[row] {
			if digit == '.' {
				continue
			}
			bit := uint16(1) << (digit - '1')
			box := (row/3)*3 + col/3
			if (rows[row]|columns[col]|boxes[box])&bit != 0 {
				return false
			}
			rows[row] |= bit
			columns[col] |= bit
			boxes[box] |= bit
		}
	}
	return true
}`
  },
  "longest-consecutive-sequence": {
    "prompt": "Find the longest run of consecutive values, regardless of input order. Aim for O(n) time.",
    "sample": "[14, 3, 5, 4, 9, 6]",
    "cue": "Only start counting at a number whose predecessor is absent.",
    "walkthrough": "Start at 3 because 2 is missing. Membership checks find 4, 5, and 6 before 7 is absent. The longest length is 4.",
    "idea": "Deduplicate into a set. A number starts a run only when its predecessor is absent, so the forward scans count each set member once. O(n) expected time and O(n) space.",
    "go": `func longestConsecutive(nums []int) int {
	values := make(map[int]struct{}, len(nums))
	for _, num := range nums {
		values[num] = struct{}{}
	}

	best := 0
	for start := range values {
		if _, exists := values[start-1]; exists {
			continue
		}
		length := 1
		for next := start + 1; ; next++ {
			if _, exists := values[next]; !exists {
				break
			}
			length++
		}
		best = max(best, length)
	}
	return best
}`
  },
  "copy-list-with-random-pointer": {
    "prompt": "Deep-copy a linked list with Next and Random links.",
    "sample": "Nodes 0 → 1 have values [7, 8]. Their Random links are [1, 0].",
    "cue": "Create every clone before connecting links so all targets are available.",
    "walkthrough": "Make clones A and B for nodes 0 and 1. Set A.Next = B, A.Random = B, and B.Random = A. Return A, with both random links pointing at clones.",
    "idea": "Allocate a clone for each original node before wiring any edges. Both Next and Random then point into the clone map, including nil links. O(n) time and O(n) auxiliary space.",
    "go": `// The judge provides Node with Val, Next, and Random fields.
func copyRandomList(head *Node) *Node {
	copies := make(map[*Node]*Node)
	for original := head; original != nil; original = original.Next {
		copies[original] = &Node{Val: original.Val}
	}
	for original := head; original != nil; original = original.Next {
		node := copies[original]
		node.Next = copies[original.Next]
		node.Random = copies[original.Random]
	}
	return copies[head]
}`
  },
  "product-of-array-except-self": {
    "prompt": "Build an array where each entry is the product of all the other entries. Use O(n) time without division.",
    "sample": "[2, 5, 3]",
    "cue": "Combine the product strictly left of the index with the product strictly right of it.",
    "walkthrough": "The prefix products are [1, 2, 10] and the suffix products are [15, 3, 1]. Pairwise multiplication gives [15, 6, 10].",
    "idea": "Fill the output with exclusive prefix products, then multiply each position by its exclusive suffix product during a backward scan. Zeros need no special handling. O(n) time and O(1) extra space beyond the output.",
    "go": `func productExceptSelf(nums []int) []int {
	product := make([]int, len(nums))
	prefix := 1
	for i, value := range nums {
		product[i] = prefix
		prefix *= value
	}

	suffix := 1
	for i := len(nums) - 1; i >= 0; i-- {
		product[i] *= suffix
		suffix *= nums[i]
	}
	return product
}`
  },
  "encode-and-decode-strings": {
    "prompt": "Pack a list of strings into one string and recover it exactly.",
    "sample": "[\"g#\", \"\", \"run\"]",
    "cue": "A byte count marks each item's boundary even when it contains the separator.",
    "walkthrough": "Encode as \"2#g#0#3#run\". Read lengths 2, 0, and 3 to recover [\"g#\", \"\", \"run\"], including the embedded # and empty item.",
    "idea": "Prefix each item with its byte length and a separator. A decoder reads that length and consumes exactly those bytes, so separators and empty strings inside the payload round-trip. O(m) time and space for m encoded bytes.",
    "go": `import (
	"strconv"
	"strings"
)

// Standalone codec. decode expects input produced by encode.
func encode(strs []string) string {
	var output strings.Builder
	for _, str := range strs {
		output.WriteString(strconv.Itoa(len(str)))
		output.WriteByte('#')
		output.WriteString(str)
	}
	return output.String()
}

func decode(encoded string) []string {
	result := make([]string, 0)
	for len(encoded) > 0 {
		separator := strings.IndexByte(encoded, '#')
		size, _ := strconv.Atoi(encoded[:separator])
		start := separator + 1
		result = append(result, encoded[start:start+size])
		encoded = encoded[start+size:]
	}
	return result
}`
  },
  "valid-palindrome": {
    "prompt": "Check whether the string reads the same both ways after keeping only letters and digits and ignoring letter case.",
    "sample": "\"No 'x' on\"",
    "cue": "Skip characters that are not letters or digits before comparing the ends.",
    "walkthrough": "The remaining lowercase characters are \"noxon\". Compare n with n and o with o, then reach the center. Return true.",
    "idea": "Walk inward from both ends, skipping bytes outside ASCII letters and digits. Compare lowercase versions of the surviving bytes. O(n) time and O(1) extra space.",
    "go": `func isPalindrome(s string) bool {
	isAlphanumeric := func(b byte) bool {
		return 'a' <= b && b <= 'z' || 'A' <= b && b <= 'Z' || '0' <= b && b <= '9'
	}
	lower := func(b byte) byte {
		if 'A' <= b && b <= 'Z' {
			return b + ('a' - 'A')
		}
		return b
	}

	left, right := 0, len(s)-1
	for left < right {
		switch {
		case !isAlphanumeric(s[left]):
			left++
		case !isAlphanumeric(s[right]):
			right--
		default:
			if lower(s[left]) != lower(s[right]) {
				return false
			}
			left++
			right--
		}
	}
	return true
}`
  },
  "two-sum-ii-input-array-is-sorted": {
    "prompt": "Find the one-based indices of two distinct entries in the sorted array whose sum is the target. Use constant extra space.",
    "sample": "numbers = [1, 4, 7, 12], target = 11",
    "cue": "When the sum is too large, the right entry cannot pair with any remaining left entry.",
    "walkthrough": "The ends give 13, so move right inward. Then 1 + 7 is too small, so move left inward. The target is 4 + 7 at [2, 3].",
    "idea": "Start with the minimum and maximum. A sum below target rules out the left value with any remaining partner, and a sum above target rules out the right value. Return the matching indices plus one. O(n) time and O(1) extra space.",
    "go": `func twoSum(numbers []int, target int) []int {
	left, right := 0, len(numbers)-1
	for left < right {
		sum := numbers[left] + numbers[right]
		switch {
		case sum < target:
			left++
		case sum > target:
			right--
		default:
			return []int{left + 1, right + 1}
		}
	}
	return nil
}`
  },
  "3sum": {
    "prompt": "Find each distinct value triple whose sum is zero.",
    "sample": "[3, -2, 0, 2, -1]",
    "cue": "After sorting, fix one value and use two pointers to find its complementing pair.",
    "walkthrough": "In [-2, -1, 0, 2, 3], fixing -2 finds pairs (-1, 3) and (0, 2). The two triples are [-2, -1, 3] and [-2, 0, 2].",
    "idea": "Sort, fix one value, and sweep the suffix with two pointers for the complementary pair. Skip repeated fixed values and repeated boundary values after each match. O(n²) time with O(log n) sorting stack space, excluding output.",
    "go": `import "slices"

func threeSum(nums []int) [][]int {
	slices.Sort(nums)
	result := make([][]int, 0)

	for i := 0; i+2 < len(nums) && nums[i] <= 0; i++ {
		if i > 0 && nums[i] == nums[i-1] {
			continue
		}
		left, right := i+1, len(nums)-1
		for left < right {
			sum := nums[i] + nums[left] + nums[right]
			switch {
			case sum < 0:
				left++
			case sum > 0:
				right--
			default:
				result = append(result, []int{nums[i], nums[left], nums[right]})
				left++
				right--
				for left < right && nums[left] == nums[left-1] {
					left++
				}
				for left < right && nums[right] == nums[right+1] {
					right--
				}
			}
		}
	}
	return result
}`
  },
  "container-with-most-water": {
    "prompt": "Return the maximum water area between any two walls.",
    "sample": "[2, 6, 4, 5]",
    "cue": "At these endpoints the shorter wall sets the height limit. Any narrower container that keeps it can only hold less water.",
    "walkthrough": "The ends hold 2 × 3 = 6. Move past height 2, then heights 6 and 5 hold 5 × 2 = 10. The maximum area is 10.",
    "idea": "Compute the current area before moving the shorter wall inward. Keeping that wall in a narrower container can only lower its achievable area. O(n) time and O(1) extra space.",
    "go": `func maxArea(height []int) int {
	best := 0
	for left, right := 0, len(height)-1; left < right; {
		best = max(best, (right-left)*min(height[left], height[right]))
		if height[left] <= height[right] {
			left++
		} else {
			right--
		}
	}
	return best
}`
  },
  "trapping-rain-water": {
    "prompt": "Compute how much water remains above the bars after rain.",
    "sample": "[3, 0, 2, 0, 4]",
    "cue": "Process the side with the lower running maximum, since it determines the water level there.",
    "walkthrough": "The right boundary is 4, and the left maximum before the final bar is 3. The three dips hold 3, 1, and 3 units. Return 7.",
    "idea": "Keep running maxima at both ends. Process the side with the lower maximum because a wall on the other side already bounds the water there. O(n) time and O(1) extra space.",
    "go": `func trap(height []int) int {
	left, right := 0, len(height)-1
	leftMax, rightMax, total := 0, 0, 0

	for left <= right {
		leftMax = max(leftMax, height[left])
		rightMax = max(rightMax, height[right])
		if leftMax <= rightMax {
			total += leftMax - height[left]
			left++
		} else {
			total += rightMax - height[right]
			right--
		}
	}
	return total
}`
  },
  "longest-substring-without-repeating-characters": {
    "prompt": "Find the length of the longest contiguous substring with distinct characters.",
    "sample": "\"pqrpqt\"",
    "cue": "A repeated character only forces the left edge past its last occurrence inside the window.",
    "walkthrough": "The second p moves the start past the first p, and the second q moves it past the first q. Appending t leaves \"rpqt\", so return 4.",
    "idea": "Store one past each byte's most recent position. After seeing it again, move the window start forward to that position if it was inside the window. O(n) time and O(1) extra space for a fixed byte alphabet.",
    "go": `func lengthOfLongestSubstring(s string) int {
	var afterPrevious [256]int
	left, best := 0, 0
	for right := 0; right < len(s); right++ {
		char := s[right]
		left = max(left, afterPrevious[char])
		afterPrevious[char] = right + 1
		best = max(best, right-left+1)
	}
	return best
}`
  },
  "longest-repeating-character-replacement": {
    "prompt": "Find the longest substring that can be made uniform with at most k edits.",
    "sample": "s = \"BBACBB\", k = 1",
    "cue": "The number of edits is the window length minus its highest character count.",
    "walkthrough": "\"BBAC\" needs two edits, so the window must shrink. \"CBB\" needs just one, and no length-four window works. Return 3.",
    "idea": "Maintain a window and its exact largest letter count. Its edit cost is its length minus that count. Recompute the maximum over 26 possible letters after shrinking. O(n) time for the fixed alphabet and O(1) extra space.",
    "go": `func characterReplacement(s string, k int) int {
	var counts [26]int
	highest := func() int {
		best := 0
		for _, count := range counts {
			best = max(best, count)
		}
		return best
	}

	left, best := 0, 0
	for right := 0; right < len(s); right++ {
		counts[s[right]-'A']++
		for right-left+1-highest() > k {
			counts[s[left]-'A']--
			left++
		}
		best = max(best, right-left+1)
	}
	return best
}`
  },
  "permutation-in-string": {
    "prompt": "Check whether the second string contains a rearrangement of the first.",
    "sample": "s1 = \"cab\", s2 = \"aacbb\"",
    "cue": "Only compare windows the length of the first string, and compare their counts.",
    "walkthrough": "The first window \"aac\" has an extra a. Sliding once gives \"acb\", whose counts match \"cab\". Return true.",
    "idea": "Compare the target letter histogram with the histogram of each equal-length window. Each slide adds one letter and removes one letter. Comparing 26 counters costs constant time, so total time is O(len(s1) + len(s2)) and extra space is O(1).",
    "go": `func checkInclusion(s1, s2 string) bool {
	k := len(s1)
	if k > len(s2) {
		return false
	}
	if k == 0 {
		return true
	}

	var required, window [26]int
	for i := 0; i < k; i++ {
		required[s1[i]-'a']++
	}
	for i := 0; i < len(s2); i++ {
		window[s2[i]-'a']++
		if i >= k {
			window[s2[i-k]-'a']--
		}
		if i >= k-1 && window == required {
			return true
		}
	}
	return false
}`
  },
  "minimum-window-substring": {
    "prompt": "Return the shortest substring containing every required character copy, or an empty string when no window qualifies.",
    "sample": "s = \"CABDAC\", t = \"AAB\"",
    "cue": "Stay aware of required multiplicity, then trim the left edge as long as coverage survives.",
    "walkthrough": "The window \"CABDA\" first supplies two As and one B. Drop the leading C to get \"ABDA\". Removing its left A breaks coverage, so return \"ABDA\".",
    "idea": "Track the outstanding count for every byte and the total number of required copies still missing. Once none are missing, trim the left edge, recording each valid candidate. O(len(s) + len(t)) time and O(1) extra space for a fixed byte alphabet.",
    "go": `func minWindow(s, t string) string {
	if len(t) == 0 {
		return ""
	}

	var need [256]int
	for i := 0; i < len(t); i++ {
		need[t[i]]++
	}

	missing, left := len(t), 0
	bestStart, bestLength := 0, len(s)+1
	for right := 0; right < len(s); right++ {
		char := s[right]
		if need[char] > 0 {
			missing--
		}
		need[char]--

		for missing == 0 {
			length := right - left + 1
			if length < bestLength {
				bestStart, bestLength = left, length
			}
			char := s[left]
			need[char]++
			if need[char] > 0 {
				missing++
			}
			left++
		}
	}
	if bestLength > len(s) {
		return ""
	}
	return s[bestStart : bestStart+bestLength]
}`
  },
  "sliding-window-maximum": {
    "prompt": "Report the maximum in each window of k consecutive values.",
    "sample": "nums = [4, 2, 6, 1, 5], k = 2",
    "cue": "Keep candidate indices ordered from greatest value to least. Expire the front index when it leaves the current window.",
    "walkthrough": "The first window's maximum is 4. Incoming 6 drops the smaller candidates and remains at the front for two windows. After 6 expires, 5 wins, giving [4, 6, 6, 5].",
    "idea": "Keep unexpired indices in descending value order. The newest value can discard older values no greater than itself, and the front of the deque is the current maximum. O(n) time and O(k) working space beyond the result.",
    "go": `func maxSlidingWindow(nums []int, k int) []int {
	result := make([]int, 0, len(nums)-k+1)
	deque := make([]int, k)
	head, size := 0, 0

	for i, value := range nums {
		if size > 0 && deque[head] <= i-k {
			head = (head + 1) % k
			size--
		}
		for size > 0 && nums[deque[(head+size-1)%k]] <= value {
			size--
		}
		deque[(head+size)%k] = i
		size++

		if i >= k-1 {
			result = append(result, nums[deque[head]])
		}
	}
	return result
}`
  },
  "valid-parentheses": {
    "prompt": "Check whether brackets close the most recently opened matching pair.",
    "sample": "\"[{()}]\"",
    "cue": "Push the closer you expect and require each actual closer to match the top.",
    "walkthrough": "The openings expect ], }, and ) in that order. The last three characters consume those expectations in reverse, leaving an empty stack. Return true.",
    "idea": "Push the required closer for each open bracket. Each closer must match the top of the stack, and no opener can remain when the input ends. O(n) time and O(n) space.",
    "go": `func isValid(s string) bool {
	expected := make([]byte, 0, len(s))
	for i := 0; i < len(s); i++ {
		switch s[i] {
		case '(':
			expected = append(expected, ')')
		case '[':
			expected = append(expected, ']')
		case '{':
			expected = append(expected, '}')
		default:
			n := len(expected)
			if n == 0 || expected[n-1] != s[i] {
				return false
			}
			expected = expected[:n-1]
		}
	}
	return len(expected) == 0
}`
  },
  "min-stack": {
    "prompt": "Support stack operations and return the current minimum in constant time.",
    "sample": "Push(5), Push(2), Push(2), Pop(), GetMin(), Pop(), GetMin()",
    "cue": "Each stack entry remembers the minimum at its own depth, including ties.",
    "walkthrough": "The minimums stored at the three depths are 5, 2, and 2. The first pop leaves a minimum of 2, and the second restores 5.",
    "idea": "Store the value and the minimum at each depth, so popping a duplicate minimum restores the previous depth correctly. Push is amortized O(1), the other operations are O(1), and n entries take O(n) space.",
    "go": `type stackEntry struct {
	value   int
	minimum int
}

type MinStack struct {
	entries []stackEntry
}

func Constructor() MinStack {
	return MinStack{}
}

func (s *MinStack) Push(val int) {
	minimum := val
	if len(s.entries) > 0 {
		minimum = min(val, s.GetMin())
	}
	s.entries = append(s.entries, stackEntry{value: val, minimum: minimum})
}

func (s *MinStack) Pop() {
	s.entries = s.entries[:len(s.entries)-1]
}

func (s *MinStack) Top() int {
	return s.entries[len(s.entries)-1].value
}

func (s *MinStack) GetMin() int {
	return s.entries[len(s.entries)-1].minimum
}`
  },
  "evaluate-reverse-polish-notation": {
    "prompt": "Evaluate an expression whose operators come after their operands.",
    "sample": "[\"9\", \"2\", \"-\", \"3\", \"/\"]",
    "cue": "The first value popped is the right operand, especially for subtraction and division.",
    "walkthrough": "Pop 2 and then 9 to produce 9 − 2 = 7. Divide 7 by 3 and truncate toward zero. Return 2.",
    "idea": "Every operator consumes the two most recent values. The first popped value is the right operand. Go integer division truncates toward zero. O(n) time and O(n) stack space.",
    "go": `import "strconv"

func evalRPN(tokens []string) int {
	stack := make([]int, 0, len(tokens))
	for _, token := range tokens {
		switch token {
		case "+", "-", "*", "/":
			n := len(stack)
			left, right := stack[n-2], stack[n-1]
			stack = stack[:n-2]
			var result int
			switch token {
			case "+":
				result = left + right
			case "-":
				result = left - right
			case "*":
				result = left * right
			case "/":
				result = left / right
			}
			stack = append(stack, result)
		default:
			value, _ := strconv.Atoi(token)
			stack = append(stack, value)
		}
	}
	return stack[0]
}`
  },
  "daily-temperatures": {
    "prompt": "Find how many days each entry waits for a strictly warmer temperature.",
    "sample": "[66, 64, 64, 68]",
    "cue": "Keep unresolved indices. An equal temperature never resolves a wait.",
    "walkthrough": "The two 64s stay unresolved until 68, which also resolves 66. Their distances to the final day give [3, 2, 1, 0].",
    "idea": "Keep a stack of unresolved indices with nonincreasing temperatures. When a strictly warmer day arrives, pop each resolved index and record the distance. O(n) time and O(n) stack space.",
    "go": `func dailyTemperatures(temperatures []int) []int {
	waits := make([]int, len(temperatures))
	unresolved := make([]int, 0)
	for day, temperature := range temperatures {
		for len(unresolved) > 0 {
			last := unresolved[len(unresolved)-1]
			if temperatures[last] >= temperature {
				break
			}
			unresolved = unresolved[:len(unresolved)-1]
			waits[last] = day - last
		}
		unresolved = append(unresolved, day)
	}
	return waits
}`
  },
  "car-fleet": {
    "prompt": "Count the fleets that arrive at the target without overtaking. Cars that first meet at the target count as one fleet.",
    "sample": "target = 12, position = [9, 5, 2], speed = [1, 3, 2]",
    "cue": "Scan nearest to farthest and merge any car that could reach no later than the fleet ahead.",
    "walkthrough": "The leading car reaches in 3 time units. The second car would take 7/3, so it joins the leader. The last car takes 5 and forms a second fleet.",
    "idea": "Sort cars from nearest to farthest. A car joins the fleet ahead if its solo arrival time is at most that fleet's time. Compare fractions with cross multiplication to handle ties exactly. O(n log n) time and O(n) space.",
    "go": `import "sort"

func carFleet(target int, position, speed []int) int {
	type car struct {
		position int
		speed    int64
	}
	cars := make([]car, len(position))
	for i, start := range position {
		cars[i] = car{position: start, speed: int64(speed[i])}
	}
	sort.Slice(cars, func(i, j int) bool { return cars[i].position > cars[j].position })

	fleets := 0
	var fleetDistance, fleetSpeed int64
	for _, current := range cars {
		distance := int64(target - current.position)
		if fleets == 0 || distance*fleetSpeed > fleetDistance*current.speed {
			fleets++
			fleetDistance, fleetSpeed = distance, current.speed
		}
	}
	return fleets
}`
  },
  "largest-rectangle-in-histogram": {
    "prompt": "Find the largest rectangle formed by consecutive histogram bars.",
    "sample": "[4, 2, 5, 3]",
    "cue": "A shorter bar fixes the right edge of every taller rectangle it pops.",
    "walkthrough": "Height 2 ends the rectangle at height 4. The final height-2 rectangle spans all four bars for area 8, beating the height-3 rectangle spanning the last two for area 6. Return 8.",
    "idea": "Store increasing heights alongside their earliest possible start. A shorter bar ends any popped rectangle and inherits that rectangle's left boundary. A final zero flushes the stack. O(n) time and O(n) space.",
    "go": `func largestRectangleArea(heights []int) int {
	type bar struct {
		start  int
		height int
	}
	stack := make([]bar, 0)
	best := 0
	for i := 0; i <= len(heights); i++ {
		height := 0
		if i < len(heights) {
			height = heights[i]
		}
		start := i
		for len(stack) > 0 && stack[len(stack)-1].height > height {
			previous := stack[len(stack)-1]
			stack = stack[:len(stack)-1]
			best = max(best, previous.height*(i-previous.start))
			start = previous.start
		}
		if len(stack) == 0 || stack[len(stack)-1].height < height {
			stack = append(stack, bar{start: start, height: height})
		}
	}
	return best
}`
  },
  "binary-search": {
    "prompt": "Find a target's zero-based index in a sorted array, or return -1.",
    "sample": "nums = [-5, -1, 2, 9, 12], target = 9",
    "cue": "Sorted order lets you keep just one half after comparing the midpoint.",
    "walkthrough": "Index 2 holds 2, which is too small. Keep indices 3 and 4, then compare index 3. Return 3.",
    "idea": "Maintain the inclusive range that could contain the target. Compare its midpoint, then discard the midpoint and the half that cannot contain the target. O(log n) time and O(1) extra space.",
    "go": `func search(nums []int, target int) int {
	low, high := 0, len(nums)-1
	for low <= high {
		mid := low + (high-low)/2
		switch {
		case nums[mid] < target:
			low = mid + 1
		case nums[mid] > target:
			high = mid - 1
		default:
			return mid
		}
	}
	return -1
}`
  },
  "search-a-2d-matrix": {
    "prompt": "Find whether a matrix contains the target when rows form one globally sorted sequence.",
    "sample": "matrix = [[2, 5, 8], [11, 14, 20]], target = 14",
    "cue": "Treat the matrix as a flat array. Divide an index by the column count for the row and take the remainder for the column.",
    "walkthrough": "Flat index 2 holds 8, so move right. Flat index 4 maps to row 1, column 1 and contains 14. Return true.",
    "idea": "Treat the rows as one sorted array. For a flat index i use row i/columns and column i%columns. O(log(rows × columns)) time and O(1) extra space.",
    "go": `func searchMatrix(matrix [][]int, target int) bool {
	if len(matrix) == 0 || len(matrix[0]) == 0 {
		return false
	}

	width := len(matrix[0])
	low, high := 0, len(matrix)*width-1
	for low <= high {
		mid := low + (high-low)/2
		value := matrix[mid/width][mid%width]
		switch {
		case value < target:
			low = mid + 1
		case value > target:
			high = mid - 1
		default:
			return true
		}
	}
	return false
}`
  },
  "koko-eating-bananas": {
    "prompt": "Find the smallest integer speed that finishes all piles within h hours.",
    "sample": "piles = [4, 8, 10], h = 6",
    "cue": "Faster speeds can only decrease the sum of rounded-up hours per pile.",
    "walkthrough": "Speed 4 needs 1 + 2 + 3 = 6 hours. Speed 3 needs 2 + 3 + 4 = 9 hours, so the minimum is 4.",
    "idea": "Binary-search the first feasible speed from 1 through the largest pile. At speed k, count ceil(pile/k) hours for each pile. O(n log M) time for largest pile M and O(1) extra space.",
    "go": `func minEatingSpeed(piles []int, h int) int {
	low, high := 1, 1
	for _, pile := range piles {
		high = max(high, pile)
	}
	for low < high {
		speed := low + (high-low)/2
		var hours int64
		for _, pile := range piles {
			hours += 1 + (int64(pile)-1)/int64(speed)
			if hours > int64(h) {
				break
			}
		}
		if hours > int64(h) {
			low = speed + 1
		} else {
			high = speed
		}
	}
	return low
}`
  },
  "find-minimum-in-rotated-sorted-array": {
    "prompt": "Find the smallest value in a rotated sorted array with distinct elements.",
    "sample": "[8, 11, 13, 2, 4, 5]",
    "cue": "Compare the midpoint with the right edge to locate the side containing the rotation break.",
    "walkthrough": "The midpoint value 13 exceeds 5, so keep [2, 4, 5]. Its midpoint 4 is below 5, so keep [2, 4]. Compare 2 with 4 and return 2.",
    "idea": "Compare the midpoint with the right edge. If the midpoint is larger, the minimum is strictly to its right. Otherwise the minimum is at the midpoint or to its left. O(log n) time and O(1) extra space.",
    "go": `func findMin(nums []int) int {
	low, high := 0, len(nums)-1
	for low < high {
		mid := low + (high-low)/2
		if nums[mid] > nums[high] {
			low = mid + 1
		} else {
			high = mid
		}
	}
	return nums[low]
}`
  },
  "search-in-rotated-sorted-array": {
    "prompt": "Find the target's zero-based index in a rotated sorted array of distinct values, or return -1. Use logarithmic time.",
    "sample": "nums = [9, 12, 14, 2, 3, 7], target = 3",
    "cue": "At least one half is sorted. Its endpoints tell you whether the target can be there.",
    "walkthrough": "At midpoint 14, the sorted left half covers values from 9 to 14, so move right. The next midpoint contains 3 at index 4.",
    "idea": "After checking the midpoint, identify the sorted half. Keep that half only if the target lies within its endpoints, otherwise keep the other half. O(log n) time and O(1) extra space.",
    "go": `func search(nums []int, target int) int {
	low, high := 0, len(nums)-1
	for low <= high {
		mid := low + (high-low)/2
		if nums[mid] == target {
			return mid
		}
		if nums[low] <= nums[mid] {
			if nums[low] <= target && target < nums[mid] {
				high = mid - 1
			} else {
				low = mid + 1
			}
		} else if nums[mid] < target && target <= nums[high] {
			low = mid + 1
		} else {
			high = mid - 1
		}
	}
	return -1
}`
  },
  "median-of-two-sorted-arrays": {
    "prompt": "Find the median of two sorted arrays using logarithmic time. Either array may be empty, but at least one value exists.",
    "sample": "a = [2, 9], b = [1, 5, 8, 12]",
    "cue": "Binary-search a partition of the shorter array until neither left boundary exceeds the opposite right boundary.",
    "walkthrough": "Put [2] and [1, 5] on the left. The largest left value is 5 and the smallest right value is 8. Their average is 6.5.",
    "idea": "Search for a cut in the smaller input. The cuts put half of the combined elements on the left, rounded up, and each left boundary must fit under the other right boundary. Read the middle value or values from those boundaries. O(log(min(m,n) + 1)) time with O(1) extra space.",
    "go": `import "math"

func findMedianSortedArrays(a, b []int) float64 {
	if len(a) > len(b) {
		a, b = b, a
	}
	leftSize := (len(a) + len(b) + 1) / 2
	low, high := 0, len(a)
	for low <= high {
		i := low + (high-low)/2
		j := leftSize - i
		leftA, rightA := math.MinInt, math.MaxInt
		leftB, rightB := math.MinInt, math.MaxInt
		if i > 0 {
			leftA = a[i-1]
		}
		if i < len(a) {
			rightA = a[i]
		}
		if j > 0 {
			leftB = b[j-1]
		}
		if j < len(b) {
			rightB = b[j]
		}
		switch {
		case leftA > rightB:
			high = i - 1
		case leftB > rightA:
			low = i + 1
		default:
			lower := float64(max(leftA, leftB))
			if (len(a)+len(b))%2 == 1 {
				return lower
			}
			return (lower + float64(min(rightA, rightB))) / 2
		}
	}
	panic("expected sorted inputs with at least one value")
}`
  },
  "time-based-key-value-store": {
    "prompt": "Store versioned values with increasing write timestamps. For a key and time, return the most recent value at or before that time, or an empty string if none exists.",
    "sample": "Set(\"mode\", \"warm\", 2), Set(\"mode\", \"ready\", 7), Get(\"mode\", 6), Get(\"mode\", 8)",
    "cue": "Search for the first timestamp strictly after the query, then take its predecessor.",
    "walkthrough": "At time 6, the first timestamp too late is 7, so return \"warm\" from time 2. At time 8, no timestamp is too late, so return \"ready\" from time 7.",
    "idea": "Set timestamps increase, so append each version to the key's slice. Get uses an upper bound for the query and reads its predecessor when one exists. Set is amortized O(1), Get is O(log k) for k versions of that key, and storage is linear in all writes.",
    "go": `import "sort"

type timedValue struct {
	value     string
	timestamp int
}

type TimeMap struct {
	versions map[string][]timedValue
}

func Constructor() TimeMap {
	return TimeMap{versions: make(map[string][]timedValue)}
}

func (m *TimeMap) Set(key, value string, timestamp int) {
	m.versions[key] = append(m.versions[key], timedValue{value: value, timestamp: timestamp})
}

func (m *TimeMap) Get(key string, timestamp int) string {
	versions := m.versions[key]
	i := sort.Search(len(versions), func(index int) bool {
		return versions[index].timestamp > timestamp
	})
	if i == 0 {
		return ""
	}
	return versions[i-1].value
}`
  },
  "reverse-linked-list": {
    "prompt": "Reverse all Next links and return the new head.",
    "sample": "7 → 4 → 9",
    "cue": "Save the next node before changing the current link.",
    "walkthrough": "Point 7 at nil, 4 at 7, and 9 at 4 while following the saved links. Return 9 → 4 → 7.",
    "idea": "Save the current node's next link before reversing it toward the reversed prefix. When the current node becomes nil, the previous pointer is the new head. O(n) time and O(1) extra space.",
    "go": `// The judge provides ListNode with Val and Next fields.
func reverseList(head *ListNode) *ListNode {
	var previous *ListNode
	for head != nil {
		next := head.Next
		head.Next = previous
		previous = head
		head = next
	}
	return previous
}`
  },
  "merge-two-sorted-lists": {
    "prompt": "Merge two sorted linked lists by joining their nodes in order.",
    "sample": "2 → 6 and 1 → 5 → 8",
    "cue": "Compare the two current heads and append the smaller one.",
    "walkthrough": "Take 1, then 2, then 5, then 6. Once the first list is empty, attach 8. The result is 1 → 2 → 5 → 6 → 8.",
    "idea": "Pick the smaller available head and splice it after a dummy-headed result. When one list is exhausted, attach the other remainder. O(m + n) time and O(1) extra space.",
    "go": `// The judge provides ListNode with Val and Next fields.
func mergeTwoLists(first, second *ListNode) *ListNode {
	dummy := &ListNode{}
	tail := dummy
	for first != nil && second != nil {
		if first.Val <= second.Val {
			tail.Next = first
			first = first.Next
		} else {
			tail.Next = second
			second = second.Next
		}
		tail = tail.Next
	}
	if first != nil {
		tail.Next = first
	} else {
		tail.Next = second
	}
	return dummy.Next
}`
  },
  "reorder-list": {
    "prompt": "Interleave a list's nodes from the front and back without changing their values.",
    "sample": "2 → 4 → 6 → 8 → 10",
    "cue": "Split near the middle, reverse the second half, and weave the two lists together.",
    "walkthrough": "Split into 2 → 4 → 6 and 8 → 10, then reverse the second half. Alternating nodes gives 2 → 10 → 4 → 8 → 6.",
    "idea": "Split so the left half has at least as many nodes as the right. Reverse the right half and interleave it with the left, preserving each node's value. O(n) time and O(1) extra space.",
    "go": `// The judge provides ListNode with Val and Next fields.
func reorderList(head *ListNode) {
	if head == nil {
		return
	}
	middle, fast := head, head.Next
	for fast != nil && fast.Next != nil {
		middle = middle.Next
		fast = fast.Next.Next
	}
	right := middle.Next
	middle.Next = nil

	var reversed *ListNode
	for right != nil {
		next := right.Next
		right.Next = reversed
		reversed = right
		right = next
	}

	left := head
	for reversed != nil {
		nextLeft, nextRight := left.Next, reversed.Next
		left.Next = reversed
		reversed.Next = nextLeft
		left, reversed = nextLeft, nextRight
	}
}`
  },
  "remove-nth-node-from-end-of-list": {
    "prompt": "Remove the nth node counting backward from the tail.",
    "sample": "4 → 1 → 6 → 8, n = 3",
    "cue": "Keep two pointers n nodes apart and use a dummy head so deleting the first node works too.",
    "walkthrough": "After the fast pointer reaches the tail, the slow pointer is at 4, just before the node to remove. Skip 1 and return 4 → 6 → 8.",
    "idea": "Move fast n links forward from a dummy head. Advance both until fast reaches the tail. Slow is then the predecessor of the node to skip, even when that node is the original head. O(n) time and O(1) extra space.",
    "go": `// The judge provides ListNode with Val and Next fields.
func removeNthFromEnd(head *ListNode, n int) *ListNode {
	dummy := &ListNode{Next: head}
	slow, fast := dummy, dummy
	for i := 0; i < n; i++ {
		fast = fast.Next
	}
	for fast.Next != nil {
		fast = fast.Next
		slow = slow.Next
	}
	slow.Next = slow.Next.Next
	return dummy.Next
}`
  },
  "add-two-numbers": {
    "prompt": "Add numbers stored as linked lists with the least significant digit first.",
    "sample": "9 → 8 and 7 → 2",
    "cue": "Keep a carry separate from the output digit at every step.",
    "walkthrough": "9 + 7 writes 6 and carries 1. Then 8 + 2 + 1 writes 1 and carries 1 again. Append the final carry to get 6 → 1 → 1.",
    "idea": "Advance through both reversed digit lists, treating missing digits as zero. Append sum modulo ten and carry sum divided by ten. Continue until neither list nor a carry remains. O(max(m,n)) time with O(1) extra space beyond the output.",
    "go": `// The judge provides ListNode with Val and Next fields.
func addTwoNumbers(l1, l2 *ListNode) *ListNode {
	dummy := &ListNode{}
	last := dummy
	carry := 0
	for l1 != nil || l2 != nil || carry != 0 {
		sum := carry
		if l1 != nil {
			sum += l1.Val
			l1 = l1.Next
		}
		if l2 != nil {
			sum += l2.Val
			l2 = l2.Next
		}
		last.Next = &ListNode{Val: sum % 10}
		last = last.Next
		carry = sum / 10
	}
	return dummy.Next
}`
  },
  "reverse-nodes-in-k-group": {
    "prompt": "Reverse each complete block of k nodes and leave any short final block alone.",
    "sample": "2 → 4 → 6 → 8 → 10, k = 2",
    "cue": "Find the end of each complete block before changing any links.",
    "walkthrough": "Reverse the first two pairs and reconnect them. The final node cannot form a pair, so return 4 → 2 → 8 → 6 → 10.",
    "idea": "Locate the kth node before altering a group. Reverse from its first node up to the saved next group's head, then reconnect both ends. An incomplete tail is untouched. O(n) time and O(1) extra space.",
    "go": `// The judge provides ListNode with Val and Next fields.
func reverseKGroup(head *ListNode, k int) *ListNode {
	if k <= 1 {
		return head
	}
	dummy := &ListNode{Next: head}
	before := dummy
	for {
		last := before
		for i := 0; i < k && last != nil; i++ {
			last = last.Next
		}
		if last == nil {
			return dummy.Next
		}
		after := last.Next
		first := before.Next
		previous := after
		for current := first; current != after; {
			next := current.Next
			current.Next = previous
			previous = current
			current = next
		}
		before.Next = last
		before = first
	}
}`
  },
  "linked-list-cycle": {
    "prompt": "Detect whether following Next links ever returns to a previously visited node.",
    "sample": "3 → 8 → 4 → 6, with 6.Next pointing to 8",
    "cue": "Inside a cycle, a two-step pointer eventually catches a one-step pointer.",
    "walkthrough": "After three rounds, both pointers reach node 6. That meeting proves there is a cycle, so return true.",
    "idea": "Advance slow by one link and fast by two. Fast reaches nil in an acyclic list, or catches slow while both are in a cycle. O(n) time and O(1) extra space.",
    "go": `// The judge provides ListNode with Val and Next fields.
func hasCycle(head *ListNode) bool {
	slow, fast := head, head
	for fast != nil && fast.Next != nil {
		slow = slow.Next
		fast = fast.Next.Next
		if slow == fast {
			return true
		}
	}
	return false
}`
  },
  "find-the-duplicate-number": {
    "prompt": "Find the one repeated value in n + 1 entries whose values range from 1 to n. Use constant extra space and leave the array unchanged.",
    "sample": "[2, 4, 1, 3, 4]",
    "cue": "Treat each value as a link to its index. Run Floyd’s algorithm from index 0 to find the cycle entrance, where two routes converge.",
    "walkthrough": "From index 0 the route follows 0 → 2 → 1 → 4 → 4. The cycle begins at 4, so the repeated number is 4.",
    "idea": "Follow nums[index] as a link from index 0. The repeated value is the cycle entrance. Meet inside the cycle with two speeds, then step from index 0 and the meeting point at equal speed to reach the entrance. O(n) time and O(1) extra space without writing to nums.",
    "go": `func findDuplicate(nums []int) int {
	slow, fast := 0, 0
	for {
		slow = nums[slow]
		fast = nums[nums[fast]]
		if slow == fast {
			break
		}
	}
	entry := 0
	for entry != slow {
		entry = nums[entry]
		slow = nums[slow]
	}
	return entry
}`
  },
  "lru-cache": {
    "prompt": "Store up to capacity keys and evict the least recently used key when inserting into a full cache.",
    "sample": "capacity = 2. Put(8, 80), Put(3, 30), Get(8), Put(6, 60), Get(3)",
    "cue": "Map a key directly to a doubly linked list node and move every touched entry to the most-recent end.",
    "walkthrough": "Get(8) returns 80 and makes key 8 most recent. Inserting key 6 evicts key 3, so the last Get(3) returns -1.",
    "idea": "Map each key to its node in a doubly linked list, with the front as most recent. Get and updates promote that node. Insertion into a full cache removes the back from both structures. O(1) expected work per operation and O(capacity) space.",
    "go": `import "container/list"

type cacheEntry struct {
	key   int
	value int
}

type LRUCache struct {
	capacity int
	recent   *list.List
	byKey    map[int]*list.Element
}

func Constructor(capacity int) LRUCache {
	return LRUCache{
		capacity: capacity,
		recent:   list.New(),
		byKey:    make(map[int]*list.Element, capacity),
	}
}

func (c *LRUCache) Get(key int) int {
	node, exists := c.byKey[key]
	if !exists {
		return -1
	}
	c.recent.MoveToFront(node)
	return node.Value.(cacheEntry).value
}

func (c *LRUCache) Put(key, value int) {
	entry := cacheEntry{key: key, value: value}
	if node, exists := c.byKey[key]; exists {
		node.Value = entry
		c.recent.MoveToFront(node)
		return
	}
	c.byKey[key] = c.recent.PushFront(entry)
	if c.recent.Len() > c.capacity {
		oldest := c.recent.Back()
		delete(c.byKey, oldest.Value.(cacheEntry).key)
		c.recent.Remove(oldest)
	}
}`
  },
  "invert-binary-tree": {
    "prompt": "Swap the left and right child of every node.",
    "sample": "Tree [5, 2, 8, 1, 3] in level order",
    "cue": "Swapping just the root is insufficient. Apply the same operation inside both subtrees.",
    "walkthrough": "Root 5 swaps 2 and 8. Node 2 also swaps its children 1 and 3. The inverted level order is [5, 8, 2, null, null, 3, 1].",
    "idea": "Swap each node’s children and invert both resulting subtrees. Visit each of n nodes once, using O(h) recursion space for height h.",
    "go": `// LeetCode provides TreeNode.
func invertTree(root *TreeNode) *TreeNode {
	if root == nil {
		return nil
	}
	root.Left, root.Right = invertTree(root.Right), invertTree(root.Left)
	return root
}`
  },
  "maximum-depth-of-binary-tree": {
    "prompt": "Count nodes on the longest path from the root to a leaf.",
    "sample": "Tree [7, 3, 9, null, 5] in level order",
    "cue": "Each node adds one to the larger depth returned by its children.",
    "walkthrough": "Node 5 gives depth 1, so node 3 gives 2. Node 9 gives 1. The root returns 1 + max(2, 1) = 3.",
    "idea": "Each nonempty subtree contributes one node plus its taller child’s depth. The empty subtree contributes zero. O(n) time and O(h) stack space.",
    "go": `// LeetCode provides TreeNode.
func maxDepth(root *TreeNode) int {
	if root == nil {
		return 0
	}
	return 1 + max(maxDepth(root.Left), maxDepth(root.Right))
}`
  },
  "diameter-of-binary-tree": {
    "prompt": "Find the number of edges on the longest path between any two nodes.",
    "sample": "Tree [8, 4, null, 2, 6, 1, null, null, 7] in level order",
    "cue": "To a parent, return one branch's depth. For a path through the current node, add both children's depths.",
    "walkthrough": "The path 1 → 2 → 4 → 6 → 7 uses four edges and never reaches root 8. The diameter is 4.",
    "idea": "Return one downward height from each node. Update the longest path with both child heights at every node because the path can turn below the root. O(n) time and O(h) stack space.",
    "go": `// LeetCode provides TreeNode.
func diameterOfBinaryTree(root *TreeNode) int {
	diameter := 0
	var height func(*TreeNode) int
	height = func(node *TreeNode) int {
		if node == nil {
			return 0
		}
		left, right := height(node.Left), height(node.Right)
		diameter = max(diameter, left+right)
		return 1 + max(left, right)
	}
	height(root)
	return diameter
}`
  },
  "balanced-binary-tree": {
    "prompt": "Check whether every node's child heights differ by at most one.",
    "sample": "Tree [4, 2, null, 1] in level order",
    "cue": "Compute heights from the leaves upward and reject as soon as a difference exceeds one.",
    "walkthrough": "Node 2 has child heights 1 and 0. Root 4 has heights 2 and 0, so the tree is not balanced.",
    "idea": "Compute heights bottom-up. Propagate −1 when a subtree is already unbalanced, so each node is evaluated once. O(n) time and O(h) stack space.",
    "go": `// LeetCode provides TreeNode.
func isBalanced(root *TreeNode) bool {
	var height func(*TreeNode) int
	height = func(node *TreeNode) int {
		if node == nil {
			return 0
		}
		left := height(node.Left)
		if left < 0 {
			return -1
		}
		right := height(node.Right)
		if right < 0 || left-right > 1 || right-left > 1 {
			return -1
		}
		return 1 + max(left, right)
	}
	return height(root) >= 0
}`
  },
  "same-tree": {
    "prompt": "Decide whether two trees have identical values and identical structure.",
    "sample": "p = [4, 2, 7], q = [4, 7, 2] in level order",
    "cue": "Compare corresponding positions, including null children and which side each child occupies.",
    "walkthrough": "Both roots equal 4, but their left children are 2 and 7. The mismatch is enough to return false.",
    "idea": "Compare corresponding nodes in lockstep. Two nils match, one nil fails, and two existing nodes must agree in value and both child positions. O(n) worst-case time and O(h) stack space for the compared nodes.",
    "go": `// LeetCode provides TreeNode.
func isSameTree(p *TreeNode, q *TreeNode) bool {
	if p == nil || q == nil {
		return p == q
	}
	return p.Val == q.Val && isSameTree(p.Left, q.Left) && isSameTree(p.Right, q.Right)
}`
  },
  "subtree-of-another-tree": {
    "prompt": "Decide whether a complete subtree rooted at one node matches the second tree.",
    "sample": "tree = [9, 4, 12, 2, 6], candidate = [4, 2, 6] in level order",
    "cue": "A matching root value starts a full same-tree comparison, including null positions.",
    "walkthrough": "Root 9 is not a candidate. At node 4, both nodes' left and right branches match all the way down, so return true.",
    "idea": "Search every possible root in the larger tree. At each matching value compare the complete subtree, including nil positions. O(nm) worst-case time for tree sizes n and m, and O(h) stack space for the larger tree height.",
    "go": `// LeetCode provides TreeNode.
func isSubtree(root *TreeNode, subRoot *TreeNode) bool {
	if subRoot == nil {
		return true
	}
	if root == nil {
		return false
	}
	return equalSubtrees(root, subRoot) ||
		isSubtree(root.Left, subRoot) ||
		isSubtree(root.Right, subRoot)
}

func equalSubtrees(a, b *TreeNode) bool {
	if a == nil || b == nil {
		return a == b
	}
	return a.Val == b.Val &&
		equalSubtrees(a.Left, b.Left) &&
		equalSubtrees(a.Right, b.Right)
}`
  },
  "lowest-common-ancestor-of-a-binary-search-tree": {
    "prompt": "Find the deepest BST node that is an ancestor of both selected nodes.",
    "sample": "Tree [10, 4, 17, 2, 7, 13, 21], p = 2, q = 7",
    "cue": "If both targets are on one side, descend there. Stop when the current value splits or equals a target.",
    "walkthrough": "Both values are below 10, so go left to 4. Now one value is on each side, so the lowest common ancestor is node 4.",
    "idea": "The BST order tells which side could contain both targets. If they split at the current node or equal it, that node is the deepest common ancestor. O(h) time and O(1) extra space.",
    "go": `// LeetCode provides TreeNode.
func lowestCommonAncestor(root, p, q *TreeNode) *TreeNode {
	low, high := min(p.Val, q.Val), max(p.Val, q.Val)
	for node := root; node != nil; {
		switch {
		case node.Val < low:
			node = node.Right
		case node.Val > high:
			node = node.Left
		default:
			return node
		}
	}
	return nil
}`
  },
  "count-good-nodes-in-binary-tree": {
    "prompt": "Count nodes whose value is at least every value earlier on their path from the root.",
    "sample": "Tree [5, 3, 8, 5, null, 7, 9] in level order",
    "cue": "Pass the largest ancestor value down each path, even if an intermediate node is smaller.",
    "walkthrough": "Root 5 qualifies. Node 3 does not, but its child 5 still meets the root's maximum. On the right, 8 and 9 qualify while 7 fails, for 4 good nodes.",
    "idea": "Carry the largest value on each root-to-node path. Count a node that meets this maximum, then pass the updated maximum into both branches. O(n) time and O(h) stack space.",
    "go": `// LeetCode provides TreeNode.
func goodNodes(root *TreeNode) int {
	if root == nil {
		return 0
	}
	var count func(*TreeNode, int) int
	count = func(node *TreeNode, pathMax int) int {
		if node == nil {
			return 0
		}
		good := 0
		if node.Val >= pathMax {
			good = 1
		}
		pathMax = max(pathMax, node.Val)
		return good + count(node.Left, pathMax) + count(node.Right, pathMax)
	}
	return count(root, root.Val)
}`
  },
  "validate-binary-search-tree": {
    "prompt": "Check whether all values satisfy strict BST ordering throughout the tree.",
    "sample": "Tree [10, 4, 15, null, null, 8, 20] in level order",
    "cue": "Carry the allowed lower and upper bounds from every ancestor, not just the parent.",
    "walkthrough": "Node 8 is less than its parent 15, but it belongs to root 10's right subtree and must exceed 10. Return false.",
    "idea": "Carry strict ancestral lower and upper bounds. A missing bound stays unbounded, so even the minimum or maximum representable key is safe. O(n) time and O(h) stack space.",
    "go": `// LeetCode provides TreeNode.
func isValidBST(root *TreeNode) bool {
	var valid func(*TreeNode, *TreeNode, *TreeNode) bool
	valid = func(node, lower, upper *TreeNode) bool {
		if node == nil {
			return true
		}
		if (lower != nil && node.Val <= lower.Val) ||
			(upper != nil && node.Val >= upper.Val) {
			return false
		}
		return valid(node.Left, lower, node) && valid(node.Right, node, upper)
	}
	return valid(root, nil, nil)
}`
  },
  "kth-smallest-element-in-a-bst": {
    "prompt": "Find the kth value in sorted order in a BST.",
    "sample": "Tree [8, 4, 11, 2, 6] in level order, k = 3",
    "cue": "Inorder traversal visits the left subtree, the node, and then the right subtree in ascending order.",
    "walkthrough": "Visit 2 first, then 4, then 6. Stop on the third visit and return 6.",
    "idea": "Use an explicit inorder stack. Decrement k only when visiting a node, and stop at zero. O(h + k) time and O(h) extra space.",
    "go": `// LeetCode provides TreeNode. The problem guarantees a valid k.
func kthSmallest(root *TreeNode, k int) int {
	stack := []*TreeNode{}
	for node := root; node != nil || len(stack) > 0; {
		for node != nil {
			stack = append(stack, node)
			node = node.Left
		}
		node = stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		k--
		if k == 0 {
			return node.Val
		}
		node = node.Right
	}
	return 0
}`
  },
  "construct-binary-tree-from-preorder-and-inorder-traversal": {
    "prompt": "Rebuild the tree from valid preorder and inorder traversals of distinct node values.",
    "sample": "preorder = [5, 2, 4, 8], inorder = [2, 4, 5, 8]",
    "cue": "The first remaining preorder value is the root. Its position in inorder splits the two subtrees.",
    "walkthrough": "Root 5 splits inorder into [2, 4] and [8]. The left subtree starts at 2 and has right child 4. The reconstructed level order is [5, 2, 8, null, 4].",
    "idea": "The next preorder value roots the current inorder interval. Look up its index once, then recursively consume its left and right intervals in that order. O(n) time and O(n) extra space.",
    "go": `// LeetCode provides TreeNode.
func buildTree(preorder []int, inorder []int) *TreeNode {
	positions := make(map[int]int, len(inorder))
	for index, value := range inorder {
		positions[value] = index
	}

	next := 0
	var build func(int, int) *TreeNode
	build = func(first, end int) *TreeNode {
		if first == end {
			return nil
		}
		value := preorder[next]
		next++
		middle := positions[value]
		return &TreeNode{
			Val:   value,
			Left:  build(first, middle),
			Right: build(middle+1, end),
		}
	}
	return build(0, len(inorder))
}`
  },
  "binary-tree-maximum-path-sum": {
    "prompt": "Find the largest sum of values on any nonempty path through the tree.",
    "sample": "Tree [3, -4, 6, null, null, 2, 9] in level order",
    "cue": "A path can join two positive branches at one node, but only one branch can extend upward.",
    "walkthrough": "Through node 6, joining children 2 and 9 gives 17. Extending the 9 branch through root 3 gives 3 + 6 + 9 = 18, which is the maximum.",
    "idea": "Return the best one-branch gain from each node. Join both positive gains only for a completed path, and initialize the global best to the root value for all-negative trees. O(n) time and O(h) stack space.",
    "go": `// LeetCode provides TreeNode. The problem guarantees a nonempty tree.
func maxPathSum(root *TreeNode) int {
	best := root.Val
	var gain func(*TreeNode) int
	gain = func(node *TreeNode) int {
		if node == nil {
			return 0
		}
		left, right := max(0, gain(node.Left)), max(0, gain(node.Right))
		best = max(best, node.Val+left+right)
		return node.Val + max(left, right)
	}
	gain(root)
	return best
}`
  },
  "serialize-and-deserialize-binary-tree": {
    "prompt": "Encode a tree so that decoding restores its values and shape.",
    "sample": "Tree [8, null, 3, 1] in level order",
    "cue": "Explicit null markers preserve where the missing children belong.",
    "walkthrough": "A preorder encoding is \"8,#,3,1,#,#,#\", where # means nil. Reading a node and then its left and right subtrees reconstructs [8, null, 3, 1].",
    "idea": "Use preorder values with a marker for every missing child. Each non-marker consumes exactly two subtree encodings. Both operations take O(n) time and O(n) space including the tokens.",
    "go": `import (
	"strconv"
	"strings"
)

// LeetCode provides TreeNode.
type Codec struct{}

func Constructor() Codec {
	return Codec{}
}

func (c *Codec) serialize(root *TreeNode) string {
	var tokens []string
	var visit func(*TreeNode)
	visit = func(node *TreeNode) {
		if node == nil {
			tokens = append(tokens, "#")
			return
		}
		tokens = append(tokens, strconv.Itoa(node.Val))
		visit(node.Left)
		visit(node.Right)
	}
	visit(root)
	return strings.Join(tokens, ",")
}

func (c *Codec) deserialize(data string) *TreeNode {
	tokens := strings.Split(data, ",")
	position := 0
	var read func() *TreeNode
	read = func() *TreeNode {
		token := tokens[position]
		position++
		if token == "#" {
			return nil
		}
		// A value token is produced by strconv.Itoa in serialize.
		value, _ := strconv.Atoi(token)
		return &TreeNode{Val: value, Left: read(), Right: read()}
	}
	return read()
}`
  },
  "binary-tree-level-order-traversal": {
    "prompt": "Group node values by depth from top to bottom.",
    "sample": "Tree [6, 2, 9, null, 4, 8] in level order",
    "cue": "Take the current queue length before adding children so one result row equals one depth.",
    "walkthrough": "The queue first yields 6, then the two nodes 2 and 9. Those enqueue 4 and 8 for the next depth. Return [[6], [2, 9], [4, 8]].",
    "idea": "Keep the current level separate from the next. Emit the current values left to right, then replace the level with its children. O(n) time and O(w) auxiliary space for maximum level width w.",
    "go": `// LeetCode provides TreeNode.
func levelOrder(root *TreeNode) [][]int {
	levels := [][]int{}
	if root == nil {
		return levels
	}
	for level := []*TreeNode{root}; len(level) > 0; {
		values := make([]int, 0, len(level))
		var children []*TreeNode
		for _, node := range level {
			values = append(values, node.Val)
			if node.Left != nil {
				children = append(children, node.Left)
			}
			if node.Right != nil {
				children = append(children, node.Right)
			}
		}
		levels = append(levels, values)
		level = children
	}
	return levels
}`
  },
  "binary-tree-right-side-view": {
    "prompt": "Return the rightmost node visible at each tree depth.",
    "sample": "Tree [6, 2, 9, null, 4, null, null, 3] in level order",
    "cue": "The last value at each breadth-first level is visible even if it comes from the root's left subtree.",
    "walkthrough": "The first two levels end at 6 and 9. Deeper levels contain only 4 and then 3, so return [6, 9, 4, 3].",
    "idea": "Traverse breadth-first in left-to-right order and save the final node of each level. A left-subtree node still counts when nothing exists to its right at that depth. O(n) time and O(w) auxiliary space.",
    "go": `// LeetCode provides TreeNode.
func rightSideView(root *TreeNode) []int {
	visible := []int{}
	if root == nil {
		return visible
	}
	for level := []*TreeNode{root}; len(level) > 0; {
		visible = append(visible, level[len(level)-1].Val)
		var children []*TreeNode
		for _, node := range level {
			if node.Left != nil {
				children = append(children, node.Left)
			}
			if node.Right != nil {
				children = append(children, node.Right)
			}
		}
		level = children
	}
	return visible
}`
  },
  "implement-trie-prefix-tree": {
    "prompt": "Implement insertion, whole-word lookup, and prefix lookup.",
    "sample": "Insert(\"goat\"), Search(\"go\"), StartsWith(\"go\"), Search(\"goat\")",
    "cue": "Reaching an existing prefix is enough for StartsWith. Search requires an end-of-word marker.",
    "walkthrough": "The path g → o exists but does not end a word, so Search(\"go\") is false and StartsWith(\"go\") is true. The path for \"goat\" ends at a marked node, so the final search is true.",
    "idea": "Follow one edge per letter. Insert creates missing edges and marks the final node. Search needs the marker, and StartsWith needs the path. O(L) time per L-letter operation.",
    "go": `type Trie struct {
	children [26]*Trie
	end      bool
}

func Constructor() Trie {
	return Trie{}
}

func (trie *Trie) Insert(word string) {
	node := trie
	for i := 0; i < len(word); i++ {
		letter := word[i] - 'a'
		if node.children[letter] == nil {
			node.children[letter] = &Trie{}
		}
		node = node.children[letter]
	}
	node.end = true
}

func (trie *Trie) Search(word string) bool {
	node := trie.find(word)
	return node != nil && node.end
}

func (trie *Trie) StartsWith(prefix string) bool {
	return trie.find(prefix) != nil
}

func (trie *Trie) find(prefix string) *Trie {
	node := trie
	for i := 0; i < len(prefix) && node != nil; i++ {
		node = node.children[prefix[i]-'a']
	}
	return node
}`
  },
  "design-add-and-search-words-data-structure": {
    "prompt": "Store words and search patterns in which a dot can match any one character.",
    "sample": "Add(\"code\"), Add(\"cove\"), Search(\"co.e\"), Search(\"c.de\"), Search(\"co.\")",
    "cue": "A dot branches across existing children one level at a time. The last node still needs an end marker.",
    "walkthrough": "The first two queries reach \"code\" or \"cove\". The last query only reaches a three-letter prefix, so the results are true, true, and false.",
    "idea": "Cache the dictionary as a trie. A literal follows one edge and a dot explores the present children. A match needs a terminal node after exactly L characters. Insertion is O(L); searches visit only reachable trie prefixes.",
    "go": `type WordDictionary struct {
	children [26]*WordDictionary
	end      bool
}

func Constructor() WordDictionary {
	return WordDictionary{}
}

func (dictionary *WordDictionary) AddWord(word string) {
	node := dictionary
	for i := 0; i < len(word); i++ {
		letter := word[i] - 'a'
		if node.children[letter] == nil {
			node.children[letter] = &WordDictionary{}
		}
		node = node.children[letter]
	}
	node.end = true
}

func (dictionary *WordDictionary) Search(word string) bool {
	var matches func(*WordDictionary, int) bool
	matches = func(node *WordDictionary, i int) bool {
		if node == nil {
			return false
		}
		if i == len(word) {
			return node.end
		}
		if word[i] != '.' {
			return matches(node.children[word[i]-'a'], i+1)
		}
		for _, next := range node.children {
			if next != nil && matches(next, i+1) {
				return true
			}
		}
		return false
	}
	return matches(dictionary, 0)
}`
  },
  "word-search-ii": {
    "prompt": "Find the distinct dictionary words formed by horizontal or vertical neighbors without reusing a cell in the same word.",
    "sample": "board = [[g,o],[e,w]], words = [\"go\", \"gow\", \"goo\"]",
    "cue": "A trie prefix tells you whether to continue the grid path. Mark the current cell until you backtrack.",
    "walkthrough": "From g, move right to o and mark \"go\" found. Moving down reaches w and finds \"gow\". There is no second o to extend the path to \"goo\", so return [\"go\", \"gow\"] in either order.",
    "idea": "Use the dictionary trie to prune impossible board paths. Mark the current cell while visiting neighbors, restore it on return, and remove exhausted trie branches so found words do not keep generating work. Time depends on viable trie prefixes and grid paths; the trie stores at most the total dictionary length.",
    "go": `type wordTrie struct {
	children      [26]*wordTrie
	childrenCount int
	word          string
}

func findWords(board [][]byte, words []string) []string {
	var found []string
	if len(board) == 0 || len(board[0]) == 0 {
		return found
	}
	root := &wordTrie{}
	for _, word := range words {
		node := root
		for i := 0; i < len(word); i++ {
			letter := word[i] - 'a'
			if node.children[letter] == nil {
				node.children[letter] = &wordTrie{}
				node.childrenCount++
			}
			node = node.children[letter]
		}
		node.word = word
	}

	rows, cols := len(board), len(board[0])
	var search func(int, int, *wordTrie)
	search = func(r, c int, node *wordTrie) {
		if r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] == '#' {
			return
		}
		letter := board[r][c]
		edge := letter - 'a'
		next := node.children[edge]
		if next == nil {
			return
		}
		if next.word != "" {
			found = append(found, next.word)
			next.word = ""
		}
		if next.childrenCount > 0 {
			board[r][c] = '#'
			search(r+1, c, next)
			search(r-1, c, next)
			search(r, c+1, next)
			search(r, c-1, next)
			board[r][c] = letter
		}
		if next.childrenCount == 0 {
			node.children[edge] = nil
			node.childrenCount--
		}
	}
	for r := range board {
		for c := range board[r] {
			search(r, c, root)
		}
	}
	return found
}`
  },
  "top-k-frequent-elements": {
    "prompt": "Return the k values that occur most often.",
    "sample": "nums = [8, 5, 8, 2, 5, 8], k = 2",
    "cue": "Count first. In a size-k min heap, the least frequent retained value is the one a new contender must beat.",
    "walkthrough": "The counts are 8 → 3, 5 → 2, and 2 → 1. The heap retains 8 and 5, so return those values in either order.",
    "idea": "Count every value before ranking. A size-k min heap puts the least frequent retained value at the root and discards weaker contenders. O(n + u log(k + 1)) time and O(u + k) space for u distinct values.",
    "go": `import "container/heap"

type frequency struct{ value, count int }
type frequencyHeap []frequency

func (h frequencyHeap) Len() int           { return len(h) }
func (h frequencyHeap) Less(i, j int) bool { return h[i].count < h[j].count }
func (h frequencyHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *frequencyHeap) Push(x any)        { *h = append(*h, x.(frequency)) }
func (h *frequencyHeap) Pop() any {
	last := (*h)[len(*h)-1]
	*h = (*h)[:len(*h)-1]
	return last
}

func topKFrequent(nums []int, k int) []int {
	counts := make(map[int]int)
	for _, value := range nums {
		counts[value]++
	}

	best := make(frequencyHeap, 0, k)
	for value, count := range counts {
		if len(best) < k {
			heap.Push(&best, frequency{value, count})
		} else if count > best[0].count {
			best[0] = frequency{value, count}
			heap.Fix(&best, 0)
		}
	}
	result := make([]int, 0, k)
	for _, entry := range best {
		result = append(result, entry.value)
	}
	return result
}`
  },
  "merge-k-sorted-lists": {
    "prompt": "Merge several sorted linked lists into one sorted list.",
    "sample": "[2 → 8, 3 → 4, 1 → 7]",
    "cue": "The heap needs only the first unmerged node from each list.",
    "walkthrough": "Start with heads 2, 3, and 1. Pop 1 and insert its successor 7. Repeating yields 1 → 2 → 3 → 4 → 7 → 8.",
    "idea": "Keep just the first unmerged node of each list in a min heap. Each pop extends the merged list and exposes at most one successor. O(k + N log(k + 1)) time and O(k) extra space for N total nodes and k input lists.",
    "go": `import "container/heap"

// LeetCode provides ListNode.
type listHeap []*ListNode

func (h listHeap) Len() int           { return len(h) }
func (h listHeap) Less(i, j int) bool { return h[i].Val < h[j].Val }
func (h listHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *listHeap) Push(x any)        { *h = append(*h, x.(*ListNode)) }
func (h *listHeap) Pop() any {
	i := len(*h) - 1
	node := (*h)[i]
	(*h)[i] = nil
	*h = (*h)[:i]
	return node
}

func mergeKLists(lists []*ListNode) *ListNode {
	var pending listHeap
	for _, head := range lists {
		if head != nil {
			pending = append(pending, head)
		}
	}
	heap.Init(&pending)

	dummy := &ListNode{}
	tail := dummy
	for len(pending) > 0 {
		node := heap.Pop(&pending).(*ListNode)
		if node.Next != nil {
			heap.Push(&pending, node.Next)
		}
		tail.Next = node
		tail = node
	}
	return dummy.Next
}`
  },
  "last-stone-weight": {
    "prompt": "Repeatedly smash the two heaviest stones and return the last weight, or zero.",
    "sample": "stones = [11, 6, 5, 2]",
    "cue": "A max heap gives the two heaviest stones after every smash and insertion.",
    "walkthrough": "Smashing 11 and 6 puts a 5 back. The two 5s destroy each other, leaving 2. Return 2.",
    "idea": "Put all weights in a max heap and remove the two largest on each smash. Only push a positive difference. Heap construction is O(n) and the complete process is O(n log(n + 1)) time.",
    "go": `import "container/heap"

type stoneHeap []int

func (h stoneHeap) Len() int           { return len(h) }
func (h stoneHeap) Less(i, j int) bool { return h[i] > h[j] }
func (h stoneHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *stoneHeap) Push(x any)        { *h = append(*h, x.(int)) }
func (h *stoneHeap) Pop() any {
	weight := (*h)[len(*h)-1]
	*h = (*h)[:len(*h)-1]
	return weight
}

func lastStoneWeight(stones []int) int {
	remaining := stoneHeap(stones)
	heap.Init(&remaining)
	for len(remaining) >= 2 {
		heavier, lighter := heap.Pop(&remaining).(int), heap.Pop(&remaining).(int)
		if heavier != lighter {
			heap.Push(&remaining, heavier-lighter)
		}
	}
	if len(remaining) == 0 {
		return 0
	}
	return remaining[0]
}`
  },
  "k-closest-points-to-origin": {
    "prompt": "Return k points closest to (0, 0).",
    "sample": "points = [[3,1], [0,-2], [-1,1]], k = 2",
    "cue": "Squared distances preserve distance order. A size-k max heap gives quick access to the farthest retained point.",
    "walkthrough": "The squared distances are 10, 4, and 2. Drop [3,1] and return [[0,-2], [-1,1]] in either order.",
    "idea": "Rank points by squared distance. A size-k max heap exposes the farthest retained point, which a closer point can replace. O(n log(k + 1)) time and O(k) extra space.",
    "go": `import "container/heap"

type pointHeap [][]int

func (h pointHeap) Len() int           { return len(h) }
func (h pointHeap) Less(i, j int) bool { return squaredDistance(h[i]) > squaredDistance(h[j]) }
func (h pointHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *pointHeap) Push(x any)        { *h = append(*h, x.([]int)) }
func (h *pointHeap) Pop() any {
	i := len(*h) - 1
	point := (*h)[i]
	(*h)[i] = nil
	*h = (*h)[:i]
	return point
}

func squaredDistance(point []int) int {
	return point[0]*point[0] + point[1]*point[1]
}

func kClosest(points [][]int, k int) [][]int {
	best := append(pointHeap(nil), points[:k]...)
	heap.Init(&best)
	for _, point := range points[k:] {
		if squaredDistance(point) < squaredDistance(best[0]) {
			best[0] = point
			heap.Fix(&best, 0)
		}
	}
	return best
}`
  },
  "kth-largest-element-in-an-array": {
    "prompt": "Find the kth value in descending order, counting duplicates.",
    "sample": "nums = [8, 2, 8, 6, 5], k = 3",
    "cue": "Keep the k largest entries. The smallest retained entry is the kth largest overall.",
    "walkthrough": "The retained entries are 8, 8, and 6. Both copies of 8 count, so the answer is 6.",
    "idea": "Maintain the k largest occurrences in a min heap. Each larger incoming value replaces the current smallest retained occurrence. O(n log(k + 1)) time and O(k) extra space.",
    "go": `import "container/heap"

type largestHeap []int

func (h largestHeap) Len() int           { return len(h) }
func (h largestHeap) Less(i, j int) bool { return h[i] < h[j] }
func (h largestHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *largestHeap) Push(x any)        { *h = append(*h, x.(int)) }
func (h *largestHeap) Pop() any {
	value := (*h)[len(*h)-1]
	*h = (*h)[:len(*h)-1]
	return value
}

func findKthLargest(nums []int, k int) int {
	best := append(largestHeap(nil), nums[:k]...)
	heap.Init(&best)
	for _, value := range nums[k:] {
		if value > best[0] {
			best[0] = value
			heap.Fix(&best, 0)
		}
	}
	return best[0]
}`
  },
  "task-scheduler": {
    "prompt": "Find the shortest schedule when identical tasks need at least n other slots between them.",
    "sample": "tasks = [A,A,A,B,B,C], n = 2",
    "cue": "The most frequent task defines compulsory gaps. Fit other tasks into those gaps before adding idle slots.",
    "walkthrough": "The A tasks occupy slots 1, 4, and 7 at the earliest. One schedule is A, B, C, A, B, idle, A. Return 7.",
    "idea": "Let f be the highest frequency and t the number of tasks with that frequency. The required frame has f−1 blocks of length n+1 and t final slots. The answer is the greater of the frame size and the total task count. O(m) time and O(1) extra space for m tasks.",
    "go": `func leastInterval(tasks []byte, n int) int {
	var counts [26]int
	peak := 0
	for _, task := range tasks {
		letter := task - 'A'
		counts[letter]++
		peak = max(peak, counts[letter])
	}

	tied := 0
	for _, count := range counts {
		if count == peak {
			tied++
		}
	}
	frame := (peak-1)*(n+1) + tied
	return max(len(tasks), frame)
}`
  },
  "design-twitter": {
    "prompt": "Return up to ten newest posts from the user and the people they currently follow.",
    "sample": "Post(1, 41), Post(2, 51), Follow(1, 2), Feed(1), Unfollow(1, 2), Feed(1)",
    "cue": "Keep per-user post histories and merge the newest available post from each followed timeline.",
    "walkthrough": "Once user 1 follows user 2, post 51 appears before post 41 because it is newer. After unfollowing, the feed contains only post 41.",
    "idea": "Keep each user’s posts in timestamp order. Heapify one current candidate from each followed timeline and the user’s own timeline. Each of at most ten pops exposes that timeline’s previous post. For F followed users, GetNewsFeed uses O(F + 10 log(F + 1)) time and O(F + 1) auxiliary space.",
    "go": `import "container/heap"

type tweet struct{ id, time int }

type Twitter struct {
	clock     int
	posts     map[int][]tweet
	following map[int]map[int]bool
}

func Constructor() Twitter {
	return Twitter{
		posts:     make(map[int][]tweet),
		following: make(map[int]map[int]bool),
	}
}

func (twitter *Twitter) PostTweet(userId, tweetId int) {
	twitter.clock++
	twitter.posts[userId] = append(twitter.posts[userId], tweet{tweetId, twitter.clock})
}

func (twitter *Twitter) Follow(followerId, followeeId int) {
	if followerId == followeeId {
		return
	}
	if twitter.following[followerId] == nil {
		twitter.following[followerId] = make(map[int]bool)
	}
	twitter.following[followerId][followeeId] = true
}

func (twitter *Twitter) Unfollow(followerId, followeeId int) {
	delete(twitter.following[followerId], followeeId)
}

type feedEntry struct {
	timeline []tweet
	index    int
}
type feedHeap []feedEntry

func (h feedHeap) Len() int { return len(h) }
func (h feedHeap) Less(i, j int) bool {
	return h[i].timeline[h[i].index].time > h[j].timeline[h[j].index].time
}
func (h feedHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *feedHeap) Push(x any)   { *h = append(*h, x.(feedEntry)) }
func (h *feedHeap) Pop() any {
	i := len(*h) - 1
	entry := (*h)[i]
	(*h)[i] = feedEntry{}
	*h = (*h)[:i]
	return entry
}

func (twitter *Twitter) GetNewsFeed(userId int) []int {
	var candidates feedHeap
	addTimeline := func(user int) {
		posts := twitter.posts[user]
		if len(posts) > 0 {
			candidates = append(candidates, feedEntry{posts, len(posts) - 1})
		}
	}
	addTimeline(userId)
	for user := range twitter.following[userId] {
		addTimeline(user)
	}
	heap.Init(&candidates)

	feed := make([]int, 0, 10)
	for len(feed) < 10 && len(candidates) > 0 {
		latest := heap.Pop(&candidates).(feedEntry)
		feed = append(feed, latest.timeline[latest.index].id)
		if latest.index > 0 {
			latest.index--
			heap.Push(&candidates, latest)
		}
	}
	return feed
}`
  },
  "kth-largest-element-in-a-stream": {
    "prompt": "Return the kth largest value after each insertion into the stream.",
    "sample": "k = 2, initial = [2, 7], add 5, then 9",
    "cue": "A min heap of size k can discard any incoming value below its root.",
    "walkthrough": "Adding 5 leaves the top two values 5 and 7, so return 5. Adding 9 pushes out 5, leaving 7 and 9, so return 7.",
    "idea": "Retain the k largest occurrences seen so far in a min heap. Each Add pushes until full or replaces the root only when the new value is larger. O(log(k + 1)) time per Add and O(k) space.",
    "go": `import "container/heap"

type topHeap []int

func (h topHeap) Len() int           { return len(h) }
func (h topHeap) Less(i, j int) bool { return h[i] < h[j] }
func (h topHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *topHeap) Push(x any)        { *h = append(*h, x.(int)) }
func (h *topHeap) Pop() any {
	value := (*h)[len(*h)-1]
	*h = (*h)[:len(*h)-1]
	return value
}

type KthLargest struct {
	k    int
	best topHeap
}

func Constructor(k int, nums []int) KthLargest {
	stream := KthLargest{k: k}
	for _, value := range nums {
		stream.Add(value)
	}
	return stream
}

func (stream *KthLargest) Add(val int) int {
	if len(stream.best) < stream.k {
		heap.Push(&stream.best, val)
	} else if val > stream.best[0] {
		stream.best[0] = val
		heap.Fix(&stream.best, 0)
	}
	return stream.best[0]
}`
  },
  "find-median-from-data-stream": {
    "prompt": "Return the median of all values inserted so far.",
    "sample": "Add(7), Add(2), Median(), Add(4), Median()",
    "cue": "Maintain a max heap for the lower half and a min heap for the upper half, with sizes differing by at most one.",
    "walkthrough": "After the first two inserts, the boundary values are 2 and 7, so the median is 4.5. Inserting 4 puts it at the middle of [2, 4, 7], so the next median is 4.",
    "idea": "Split values across a max heap for the lower half and a min heap for the upper half. Keep the lower half equally large or one larger. Their top values give the median. O(log(n + 1)) per insertion and O(1) per median query.",
    "go": `import "container/heap"

type medianHeap struct {
	values     []int
	descending bool
}

func (h medianHeap) Len() int { return len(h.values) }
func (h medianHeap) Less(i, j int) bool {
	if h.descending {
		return h.values[i] > h.values[j]
	}
	return h.values[i] < h.values[j]
}
func (h medianHeap) Swap(i, j int) { h.values[i], h.values[j] = h.values[j], h.values[i] }
func (h *medianHeap) Push(x any)   { h.values = append(h.values, x.(int)) }
func (h *medianHeap) Pop() any {
	value := h.values[len(h.values)-1]
	h.values = h.values[:len(h.values)-1]
	return value
}

type MedianFinder struct {
	lower medianHeap
	upper medianHeap
}

func Constructor() MedianFinder {
	return MedianFinder{lower: medianHeap{descending: true}}
}

func (finder *MedianFinder) AddNum(num int) {
	if finder.lower.Len() == 0 || num <= finder.lower.values[0] {
		heap.Push(&finder.lower, num)
	} else {
		heap.Push(&finder.upper, num)
	}
	if finder.lower.Len() > finder.upper.Len()+1 {
		heap.Push(&finder.upper, heap.Pop(&finder.lower))
	} else if finder.upper.Len() > finder.lower.Len() {
		heap.Push(&finder.lower, heap.Pop(&finder.upper))
	}
}

func (finder *MedianFinder) FindMedian() float64 {
	lower := float64(finder.lower.values[0])
	if finder.lower.Len() > finder.upper.Len() {
		return lower
	}
	return (lower + float64(finder.upper.values[0])) / 2
}`
  },
  "generate-parentheses": {
    "prompt": "Generate all balanced sequences that use exactly n pairs of parentheses.",
    "sample": "n = 2",
    "cue": "Open a pair while any opens remain. Close only when there is an unmatched open.",
    "walkthrough": "Starting with \"(\", a second open leads to \"(())\". Closing immediately leads to \"()()\". These are the two results.",
    "idea": "Build only legal prefixes. Add an open while fewer than n have been placed, and close only when there is an unmatched open. O(n Cₙ) time for Cₙ answers and O(n) working space apart from output.",
    "go": `func generateParenthesis(n int) []string {
	var answers []string
	path := make([]byte, 0, 2*n)
	var build func(int, int)
	build = func(open, closed int) {
		if closed == n {
			answers = append(answers, string(path))
			return
		}
		if open < n {
			path = append(path, '(')
			build(open+1, closed)
			path = path[:len(path)-1]
		}
		if closed < open {
			path = append(path, ')')
			build(open, closed+1)
			path = path[:len(path)-1]
		}
	}
	build(0, 0)
	return answers
}`
  },
  "subsets": {
    "prompt": "List every subset of a list of distinct values.",
    "sample": "[2, 7]",
    "cue": "Each element gives two branches, include it or skip it.",
    "walkthrough": "Skipping 2 leaves [] and [7]. Including 2 leaves [2] and [2, 7]. Return all four subsets.",
    "idea": "For every index, branch once without the value and once with it. Copy the path at each leaf so later backtracking cannot change a saved subset. O(n·2ⁿ) time including the output and O(n) working space.",
    "go": `func subsets(nums []int) [][]int {
	var answers [][]int
	path := make([]int, 0, len(nums))
	var visit func(int)
	visit = func(i int) {
		if i == len(nums) {
			answers = append(answers, append([]int{}, path...))
			return
		}
		visit(i + 1)
		path = append(path, nums[i])
		visit(i + 1)
		path = path[:len(path)-1]
	}
	visit(0)
	return answers
}`
  },
  "combination-sum": {
    "prompt": "Find unique combinations of distinct positive candidates that sum to the target. Each candidate may be reused.",
    "sample": "candidates = [2, 5, 6], target = 8",
    "cue": "Keep the current candidate index when reusing it, and move forward to avoid reordering the same combination.",
    "walkthrough": "Reuse 2 four times, or pick 2 and then 6. After choosing 5, the remaining 3 cannot be filled without revisiting a smaller index, so the results are [[2, 2, 2, 2], [2, 6]].",
    "idea": "Pick candidates in nondecreasing index order, which avoids reordered duplicates. Recurse from the same index to allow reuse. Positive values bound recursion depth by target divided by the smallest candidate; the search can be exponential.",
    "go": `import "sort"

func combinationSum(candidates []int, target int) [][]int {
	sort.Ints(candidates)
	var answers [][]int
	var path []int
	var visit func(int, int)
	visit = func(start, remaining int) {
		if remaining == 0 {
			answers = append(answers, append([]int{}, path...))
			return
		}
		for i := start; i < len(candidates) && candidates[i] <= remaining; i++ {
			path = append(path, candidates[i])
			visit(i, remaining-candidates[i])
			path = path[:len(path)-1]
		}
	}
	visit(0, target)
	return answers
}`
  },
  "permutations": {
    "prompt": "List all orders of a list of distinct values.",
    "sample": "[4, 9, 2]",
    "cue": "At each position, choose one unused value and release it on backtrack.",
    "walkthrough": "Starting with 4 yields [4, 9, 2] and [4, 2, 9]. Starting with 9 yields [9, 4, 2] and [9, 2, 4]. Starting with 2 yields [2, 4, 9] and [2, 9, 4].",
    "idea": "Claim one unused index per position, then release it when returning from that branch. Copy the completed path. O(n·n!) time and O(n) working space apart from output.",
    "go": `func permute(nums []int) [][]int {
	var answers [][]int
	used := make([]bool, len(nums))
	path := make([]int, 0, len(nums))
	var visit func()
	visit = func() {
		if len(path) == len(nums) {
			answers = append(answers, append([]int{}, path...))
			return
		}
		for i, value := range nums {
			if used[i] {
				continue
			}
			used[i] = true
			path = append(path, value)
			visit()
			path = path[:len(path)-1]
			used[i] = false
		}
	}
	visit()
	return answers
}`
  },
  "subsets-ii": {
    "prompt": "List distinct subsets when a value can occur more than once.",
    "sample": "[3, 3, 8]",
    "cue": "Sort first and skip equal sibling choices at the same recursion depth.",
    "walkthrough": "The first 3 can be followed by the second 3 on a deeper branch. Skip the duplicate root-level choice so the result is [[], [3], [3, 3], [3, 3, 8], [3, 8], [8]].",
    "idea": "Sort equal values next to each other and skip equal sibling starts. Equal picks deeper in the same path remain legal. Worst-case O(n·2ⁿ) time and O(n) working space apart from output.",
    "go": `import "sort"

func subsetsWithDup(nums []int) [][]int {
	sort.Ints(nums)
	var answers [][]int
	path := make([]int, 0, len(nums))
	var visit func(int)
	visit = func(start int) {
		answers = append(answers, append([]int{}, path...))
		for i := start; i < len(nums); i++ {
			if i > start && nums[i] == nums[i-1] {
				continue
			}
			path = append(path, nums[i])
			visit(i + 1)
			path = path[:len(path)-1]
		}
	}
	visit(0)
	return answers
}`
  },
  "combination-sum-ii": {
    "prompt": "Find unique combinations that reach a target when each input position can be used once.",
    "sample": "candidates = [2, 2, 3, 6, 7], target = 7",
    "cue": "Sort, skip duplicate sibling choices, and advance the starting index after each pick.",
    "walkthrough": "Use both positions holding 2 and then 3 to get [2, 2, 3]. The standalone 7 is also valid. Return [[2, 2, 3], [7]].",
    "idea": "Sort, skip equal sibling choices, and recurse to the next index after a pick. Stop when values exceed the remaining target. Worst-case O(n·2ⁿ) time and O(n) working space apart from output.",
    "go": `import "sort"

func combinationSum2(candidates []int, target int) [][]int {
	sort.Ints(candidates)
	var answers [][]int
	path := make([]int, 0, len(candidates))
	var visit func(int, int)
	visit = func(start, remaining int) {
		if remaining == 0 {
			answers = append(answers, append([]int{}, path...))
			return
		}
		for i := start; i < len(candidates) && candidates[i] <= remaining; i++ {
			if i > start && candidates[i] == candidates[i-1] {
				continue
			}
			path = append(path, candidates[i])
			visit(i+1, remaining-candidates[i])
			path = path[:len(path)-1]
		}
	}
	visit(0, target)
	return answers
}`
  },
  "word-search": {
    "prompt": "Check whether horizontal or vertical neighbors can spell the word without revisiting a cell.",
    "sample": "board = [[m,a,o],[t,p,s]], word = \"maps\"",
    "cue": "DFS follows the next character and marks the current cell until that branch ends.",
    "walkthrough": "From m at (0,0), go right to a, down to p, then right to s. All cells are distinct, so return true.",
    "idea": "Start a first-character search at every cell. Temporarily mark the cells in that branch, then restore them even after a match. Each search is at most word length L deep; an upper bound is O(rows·cols·4ᴸ) time and O(L) stack space.",
    "go": `func exist(board [][]byte, word string) bool {
	rows, cols := len(board), len(board[0])
	if len(word) > rows*cols {
		return false
	}
	var search func(int, int, int) bool
	search = func(r, c, i int) bool {
		if r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] != word[i] {
			return false
		}
		if i == len(word)-1 {
			return true
		}
		original := board[r][c]
		board[r][c] = '#'
		matched := search(r+1, c, i+1) || search(r-1, c, i+1) ||
			search(r, c+1, i+1) || search(r, c-1, i+1)
		board[r][c] = original
		return matched
	}
	for r := range board {
		for c := range board[r] {
			if search(r, c, 0) {
				return true
			}
		}
	}
	return false
}`
  },
  "palindrome-partitioning": {
    "prompt": "Find every way to split the string into palindromic chunks.",
    "sample": "s = \"baab\"",
    "cue": "Choose the next palindromic prefix, then backtrack over the suffix.",
    "walkthrough": "Single letters give [\"b\",\"a\",\"a\",\"b\"]. Taking \"aa\" in the middle gives [\"b\",\"aa\",\"b\"], and taking the whole string gives [\"baab\"].",
    "idea": "Precompute which intervals are palindromic, then branch only on palindromic prefixes of the remaining suffix. Copy each full partition. O(n² + n·2ⁿ) worst-case time and O(n²) working space apart from output.",
    "go": `func partition(s string) [][]string {
	n := len(s)
	palindrome := make([][]bool, n)
	for i := n - 1; i >= 0; i-- {
		palindrome[i] = make([]bool, n)
		for j := i; j < n; j++ {
			palindrome[i][j] = s[i] == s[j] && (j-i < 2 || palindrome[i+1][j-1])
		}
	}

	var answers [][]string
	path := make([]string, 0, n)
	var visit func(int)
	visit = func(start int) {
		if start == n {
			answers = append(answers, append([]string{}, path...))
			return
		}
		for end := start; end < n; end++ {
			if palindrome[start][end] {
				path = append(path, s[start:end+1])
				visit(end + 1)
				path = path[:len(path)-1]
			}
		}
	}
	visit(0)
	return answers
}`
  },
  "letter-combinations-of-a-phone-number": {
    "prompt": "Return all letter combinations for a string of keypad digits from 2 through 9.",
    "sample": "digits = \"72\"",
    "cue": "Each digit contributes exactly one letter at its own position.",
    "walkthrough": "Pair each of p, q, r, s with a, b, c. The twelve outputs are pa, pb, pc, qa, qb, qc, ra, rb, rc, sa, sb, and sc.",
    "idea": "At each digit, choose one of its mapped letters and recurse to the next digit. A completed path yields one answer. With L digits and C combinations, time is O(L·C) and working space is O(L).",
    "go": `func letterCombinations(digits string) []string {
	if len(digits) == 0 {
		return []string{}
	}
	keypad := [8]string{"abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"}
	var answers []string
	path := make([]byte, len(digits))
	var build func(int)
	build = func(i int) {
		if i == len(digits) {
			answers = append(answers, string(path))
			return
		}
		letters := keypad[digits[i]-'2']
		for j := 0; j < len(letters); j++ {
			path[i] = letters[j]
			build(i + 1)
		}
	}
	build(0)
	return answers
}`
  },
  "n-queens": {
    "prompt": "Place one queen per row so no two queens attack each other.",
    "sample": "n = 4",
    "cue": "Track occupied columns and the two diagonal keys row − col and row + col.",
    "walkthrough": "The zero-based column sequences [1,3,0,2] and [2,0,3,1] both avoid every occupied key. They give the two boards, with a Q at each listed column and dots elsewhere.",
    "idea": "Place one queen in each row and reject a column or diagonal already occupied. Undo those three marks on return. The search visits at most factorially many row assignments, and each emitted board uses O(n²) time and space.",
    "go": `import "strings"

func solveNQueens(n int) [][]string {
	rows := make([]string, n)
	for c := 0; c < n; c++ {
		rows[c] = strings.Repeat(".", c) + "Q" + strings.Repeat(".", n-c-1)
	}

	var answers [][]string
	board := make([]string, n)
	columns := make([]bool, n)
	descending := make([]bool, 2*n-1)
	ascending := make([]bool, 2*n-1)
	var place func(int)
	place = func(r int) {
		if r == n {
			answers = append(answers, append([]string{}, board...))
			return
		}
		for c := 0; c < n; c++ {
			down, up := r-c+n-1, r+c
			if columns[c] || descending[down] || ascending[up] {
				continue
			}
			columns[c], descending[down], ascending[up] = true, true, true
			board[r] = rows[c]
			place(r + 1)
			columns[c], descending[down], ascending[up] = false, false, false
		}
	}
	place(0)
	return answers
}`
  },
  "number-of-islands": {
    "prompt": "Count the four-directionally connected groups of land.",
    "sample": "grid = [[\"1\",\"0\",\"1\"],[\"1\",\"0\",\"1\"],[\"0\",\"1\",\"0\"]]",
    "cue": "Each unvisited land cell starts one flood fill that marks its whole island.",
    "walkthrough": "The two left cells connect, and so do the two right cells. The lower middle cell only touches them diagonally, so the answer is 3.",
    "idea": "Count a component when you find its first unvisited land cell, then erase its entire four-neighbor component. Time O(rows × cols), with up to O(rows × cols) DFS stack space. The grid is modified.",
    "go": `func numIslands(grid [][]byte) int {
	if len(grid) == 0 || len(grid[0]) == 0 {
		return 0
	}
	rows, cols := len(grid), len(grid[0])
	var erase func(int, int)
	erase = func(r, c int) {
		if r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] != '1' {
			return
		}
		grid[r][c] = '0'
		erase(r-1, c)
		erase(r+1, c)
		erase(r, c-1)
		erase(r, c+1)
	}

	islands := 0
	for r := range grid {
		for c, cell := range grid[r] {
			if cell == '1' {
				islands++
				erase(r, c)
			}
		}
	}
	return islands
}`
  },
  "max-area-of-island": {
    "prompt": "Find the largest number of cells in one four-directional island.",
    "sample": "grid = [[1,1,0],[0,1,0],[1,0,1]]",
    "cue": "Flood fill from an unvisited 1 and count each cell just once.",
    "walkthrough": "The top-left pair reaches the center, giving area 3. Both bottom corners are isolated, so the largest area is 3.",
    "idea": "Flood-fill each island once. Return one plus the sizes of the still-unvisited land reachable from its four neighbors, and keep the largest component size. Time and worst-case DFS stack space O(rows × cols). The grid is modified.",
    "go": `func maxAreaOfIsland(grid [][]int) int {
	if len(grid) == 0 || len(grid[0]) == 0 {
		return 0
	}
	rows, cols := len(grid), len(grid[0])
	var area func(int, int) int
	area = func(r, c int) int {
		if r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] != 1 {
			return 0
		}
		grid[r][c] = 0
		return 1 + area(r-1, c) + area(r+1, c) + area(r, c-1) + area(r, c+1)
	}

	best := 0
	for r := range grid {
		for c := range grid[r] {
			best = max(best, area(r, c))
		}
	}
	return best
}`
  },
  "surrounded-regions": {
    "prompt": "Flip O cells that cannot reach the board edge through other O cells.",
    "sample": "board = [[\"X\",\"O\",\"X\",\"X\"],[\"X\",\"O\",\"X\",\"X\"],[\"X\",\"X\",\"O\",\"X\"],[\"X\",\"X\",\"X\",\"X\"]]",
    "cue": "Mark the O cells reachable from the border before changing any cells.",
    "walkthrough": "The O in the top row protects the O directly below it. The third-row O has no route out, so the result is [[\"X\",\"O\",\"X\",\"X\"],[\"X\",\"O\",\"X\",\"X\"],[\"X\",\"X\",\"X\",\"X\"],[\"X\",\"X\",\"X\",\"X\"]].",
    "idea": "Protect the O cells reachable from the border with a temporary mark. Flip the remaining O cells and restore the marks. Time and worst-case DFS stack space O(rows × cols).",
    "go": `func solve(board [][]byte) {
	if len(board) == 0 || len(board[0]) == 0 {
		return
	}
	rows, cols := len(board), len(board[0])
	var protect func(int, int)
	protect = func(r, c int) {
		if r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] != 'O' {
			return
		}
		board[r][c] = 'S'
		protect(r-1, c)
		protect(r+1, c)
		protect(r, c-1)
		protect(r, c+1)
	}

	for r := range board {
		protect(r, 0)
		protect(r, cols-1)
	}
	for c := range board[0] {
		protect(0, c)
		protect(rows-1, c)
	}
	for r := range board {
		for c, cell := range board[r] {
			switch cell {
			case 'O':
				board[r][c] = 'X'
			case 'S':
				board[r][c] = 'O'
			}
		}
	}
}`
  },
  "rotting-oranges": {
    "prompt": "Find how many minutes pass before every fresh orange is rotten. Return −1 if any fresh orange cannot be reached.",
    "sample": "grid = [[2,1,0,1,2]]",
    "cue": "Start from all rotten oranges together and advance one breadth-first layer per minute. Count fresh oranges still unvisited when the queue runs out.",
    "walkthrough": "At minute 1 each outer rotten orange reaches the fresh neighbor next to it. No fresh oranges remain, so return 1.",
    "idea": "Run a multi-source BFS. Mark a fresh neighbor rotten at enqueue time, advance one minute per frontier, and return −1 if a fresh orange remains once the queue empties. Time and space O(rows × cols).",
    "go": `func orangesRotting(grid [][]int) int {
	rows, cols := len(grid), len(grid[0])
	queue := make([][2]int, 0)
	fresh := 0
	for r, row := range grid {
		for c, cell := range row {
			if cell == 2 {
				queue = append(queue, [2]int{r, c})
			} else if cell == 1 {
				fresh++
			}
		}
	}

	directions := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	minutes := 0
	for len(queue) > 0 && fresh > 0 {
		frontier := len(queue)
		for _, orange := range queue[:frontier] {
			for _, step := range directions {
				r, c := orange[0]+step[0], orange[1]+step[1]
				if r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] != 1 {
					continue
				}
				grid[r][c] = 2
				fresh--
				queue = append(queue, [2]int{r, c})
			}
		}
		queue = queue[frontier:]
		minutes++
	}

	if fresh > 0 {
		return -1
	}
	return minutes
}`
  },
  "walls-and-gates": {
    "prompt": "Fill each empty room in place with its shortest distance to any gate, leaving unreachable rooms unchanged.",
    "sample": "rooms = [[0,INF,INF],[INF,-1,0]], INF = 2147483647",
    "cue": "Spread from every gate at once so a room's first visit uses its nearest gate.",
    "walkthrough": "The rooms beside either gate are reached in one step. The wall stays put and the result is [[0,1,1],[1,-1,0]].",
    "idea": "Seed one BFS with all gates. The first time an empty room is reached, its predecessor distance plus one is optimal. Time and space O(rows × cols).",
    "go": `func wallsAndGates(rooms [][]int) {
	if len(rooms) == 0 || len(rooms[0]) == 0 {
		return
	}

	const empty = 2147483647
	rows, cols := len(rooms), len(rooms[0])
	queue := make([][2]int, 0)
	for r, row := range rooms {
		for c, room := range row {
			if room == 0 {
				queue = append(queue, [2]int{r, c})
			}
		}
	}

	directions := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	for head := 0; head < len(queue); head++ {
		gateDistance := rooms[queue[head][0]][queue[head][1]]
		for _, step := range directions {
			r, c := queue[head][0]+step[0], queue[head][1]+step[1]
			if r < 0 || r >= rows || c < 0 || c >= cols || rooms[r][c] != empty {
				continue
			}
			rooms[r][c] = gateDistance + 1
			queue = append(queue, [2]int{r, c})
		}
	}
}`
  },
  "clone-graph": {
    "prompt": "Make a deep copy of the connected graph starting at node 1.",
    "sample": "adjacency lists = [[2,3],[1,3],[1,2]]",
    "cue": "Record each clone before following neighbors so a cycle points back to the same clone.",
    "walkthrough": "Create copies of 1, 2, and 3 and reconnect the triangle through the map. The new graph has adjacency lists [[2,3],[1,3],[1,2]], with no original nodes reused.",
    "idea": "Map each original pointer to its clone. Register a clone before recursing through its neighbors so cycles and shared neighbors reuse that exact clone. O(V + E) time and O(V) auxiliary space, excluding the cloned graph.",
    "go": `// The judge defines Node with fields Val int and Neighbors []*Node.
func cloneGraph(node *Node) *Node {
	copies := make(map[*Node]*Node)
	var clone func(*Node) *Node
	clone = func(original *Node) *Node {
		if original == nil {
			return nil
		}
		if existing, ok := copies[original]; ok {
			return existing
		}

		replica := &Node{
			Val:       original.Val,
			Neighbors: make([]*Node, 0, len(original.Neighbors)),
		}
		copies[original] = replica
		for _, neighbor := range original.Neighbors {
			replica.Neighbors = append(replica.Neighbors, clone(neighbor))
		}
		return replica
	}
	return clone(node)
}`
  },
  "pacific-atlantic-water-flow": {
    "prompt": "Find the cells whose water can reach both oceans.",
    "sample": "heights = [[1,3],[2,1]]",
    "cue": "Search backward from each ocean, stepping only to neighbors at least as high.",
    "walkthrough": "The high cells at (0,1) and (1,0) already touch both oceans. Each of the other cells is too low to reach the opposite ocean, so return [[0,1],[1,0]].",
    "idea": "Start a reverse search at the edges touching each ocean. Reverse moves can go to equal or higher cells. Return the intersection of the two reachability grids. Time and space O(rows × cols).",
    "go": `func pacificAtlantic(heights [][]int) [][]int {
	rows, cols := len(heights), len(heights[0])
	var pacific, atlantic [][2]int
	for r := range heights {
		pacific = append(pacific, [2]int{r, 0})
		atlantic = append(atlantic, [2]int{r, cols - 1})
	}
	for c := range heights[0] {
		pacific = append(pacific, [2]int{0, c})
		atlantic = append(atlantic, [2]int{rows - 1, c})
	}

	directions := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	reachable := func(queue [][2]int) []bool {
		seen := make([]bool, rows*cols)
		for _, border := range queue {
			seen[border[0]*cols+border[1]] = true
		}
		for head := 0; head < len(queue); head++ {
			r, c := queue[head][0], queue[head][1]
			for _, step := range directions {
				nr, nc := r+step[0], c+step[1]
				if nr < 0 || nr >= rows || nc < 0 || nc >= cols {
					continue
				}
				id := nr*cols + nc
				if !seen[id] && heights[nr][nc] >= heights[r][c] {
					seen[id] = true
					queue = append(queue, [2]int{nr, nc})
				}
			}
		}
		return seen
	}

	fromPacific, fromAtlantic := reachable(pacific), reachable(atlantic)
	result := make([][]int, 0)
	for r := range heights {
		for c := range heights[r] {
			if fromPacific[r*cols+c] && fromAtlantic[r*cols+c] {
				result = append(result, []int{r, c})
			}
		}
	}
	return result
}`
  },
  "word-ladder": {
    "prompt": "Count the words in the shortest chain from the start word to the target. Change exactly one letter per step, use dictionary words after the start, and return 0 if no chain exists.",
    "sample": "begin = \"cat\", end = \"dog\", words = [\"cot\",\"dot\",\"dog\",\"dag\"]",
    "cue": "One changed letter is one edge, so breadth-first search finds the shortest chain.",
    "walkthrough": "The first new word is \"cot\", followed by \"dot\" and then \"dog\". The chain contains 4 words including \"cat\".",
    "idea": "BFS one letter change at a time. Remove dictionary words when you enqueue them so their first discovery is their shortest chain. The start counts as word one. With N words of length L, candidate creation and hashing take O(26 × N × L²) time. The queue and set use O(N × L) space.",
    "go": `func ladderLength(beginWord string, endWord string, wordList []string) int {
	remaining := make(map[string]bool, len(wordList))
	for _, word := range wordList {
		remaining[word] = true
	}
	if !remaining[endWord] {
		return 0
	}

	delete(remaining, beginWord)
	queue := []string{beginWord}
	for length := 1; len(queue) != 0; length++ {
		frontier := len(queue)
		for _, word := range queue[:frontier] {
			if word == endWord {
				return length
			}
			candidate := []byte(word)
			for i, old := range candidate {
				for ch := byte('a'); ch <= 'z'; ch++ {
					if ch == old {
						continue
					}
					candidate[i] = ch
					next := string(candidate)
					if remaining[next] {
						delete(remaining, next)
						queue = append(queue, next)
					}
				}
				candidate[i] = old
			}
		}
		queue = queue[frontier:]
	}
	return 0
}`
  },
  "course-schedule": {
    "prompt": "Decide whether every course can be taken after its prerequisites.",
    "sample": "courses = 4, pairs = [[2,0],[2,1],[3,2]]",
    "cue": "A course is ready when all incoming prerequisite edges have been removed.",
    "walkthrough": "Start with 0 and 1, then 2 becomes ready, which unlocks 3. All 4 courses can be taken, so return true.",
    "idea": "Each edge leads from a prerequisite to the course it unlocks. Process zero-indegree courses and decrement their successors. A cycle blocks at least one course. O(V + E) time and space.",
    "go": `func canFinish(numCourses int, prerequisites [][]int) bool {
	edges := make([][]int, numCourses)
	indegree := make([]int, numCourses)
	for _, pair := range prerequisites {
		course, prerequisite := pair[0], pair[1]
		edges[prerequisite] = append(edges[prerequisite], course)
		indegree[course]++
	}

	queue := make([]int, 0, numCourses)
	for course, pending := range indegree {
		if pending == 0 {
			queue = append(queue, course)
		}
	}
	for head := 0; head < len(queue); head++ {
		for _, course := range edges[queue[head]] {
			indegree[course]--
			if indegree[course] == 0 {
				queue = append(queue, course)
			}
		}
	}
	return len(queue) == numCourses
}`
  },
  "course-schedule-ii": {
    "prompt": "Produce one order that satisfies every prerequisite, or return an empty order if no such order exists.",
    "sample": "courses = 4, pairs = [[1,0],[3,1],[2,3]]",
    "cue": "Count incoming edges and enqueue a course as soon as its count hits zero.",
    "walkthrough": "Only 0 is initially ready. Removing each dependency unlocks the next course in turn, giving [0,1,3,2].",
    "idea": "Use a topological order, releasing each course only after its last prerequisite is processed. If the queue never includes every course, return an empty order. O(V + E) time and space.",
    "go": `func findOrder(numCourses int, prerequisites [][]int) []int {
	edges := make([][]int, numCourses)
	indegree := make([]int, numCourses)
	for _, pair := range prerequisites {
		course, prerequisite := pair[0], pair[1]
		edges[prerequisite] = append(edges[prerequisite], course)
		indegree[course]++
	}

	order := make([]int, 0, numCourses)
	for course, pending := range indegree {
		if pending == 0 {
			order = append(order, course)
		}
	}
	for head := 0; head < len(order); head++ {
		for _, course := range edges[order[head]] {
			indegree[course]--
			if indegree[course] == 0 {
				order = append(order, course)
			}
		}
	}
	if len(order) != numCourses {
		return []int{}
	}
	return order
}`
  },
  "alien-dictionary": {
    "prompt": "Infer a valid order of the letters present in the sorted words, or return an empty string if no such order exists.",
    "sample": "words = [\"za\",\"zb\",\"ca\",\"cb\"]",
    "cue": "The first mismatch in each adjacent pair gives an ordering edge. Reject a longer word before its exact prefix, and reject cycles in the resulting graph.",
    "walkthrough": "The pairs provide a before b and z before c. One valid order containing all four letters is \"azbc\".",
    "idea": "Register every letter, then add the first differing-letter edge from each adjacent pair. Reject a longer word before its exact prefix and reject cycles. O(total input characters + V + E) time with constant auxiliary space for the 26-letter alphabet.",
    "go": `func alienOrder(words []string) string {
	var present [26]bool
	var indegree [26]int
	var edges [26][]int
	var seenEdge [26][26]bool
	letters := 0
	for _, word := range words {
		for i := range word {
			letter := word[i] - 'a'
			if !present[letter] {
				present[letter] = true
				letters++
			}
		}
	}

	for i := 1; i < len(words); i++ {
		first, second := words[i-1], words[i]
		shared := min(len(first), len(second))
		j := 0
		for j < shared && first[j] == second[j] {
			j++
		}
		if j == shared {
			if len(first) > len(second) {
				return ""
			}
			continue
		}
		from, to := int(first[j]-'a'), int(second[j]-'a')
		if !seenEdge[from][to] {
			seenEdge[from][to] = true
			edges[from] = append(edges[from], to)
			indegree[to]++
		}
	}

	queue := make([]int, 0, letters)
	for letter, exists := range present {
		if exists && indegree[letter] == 0 {
			queue = append(queue, letter)
		}
	}
	order := make([]byte, 0, letters)
	for head := 0; head < len(queue); head++ {
		current := queue[head]
		order = append(order, byte(current)+'a')
		for _, next := range edges[current] {
			indegree[next]--
			if indegree[next] == 0 {
				queue = append(queue, next)
			}
		}
	}
	if len(order) != letters {
		return ""
	}
	return string(order)
}`
  },
  "redundant-connection": {
    "prompt": "Return an edge whose removal leaves a tree. If several qualify, return the one appearing last in the input.",
    "sample": "edges = [[1,2],[2,3],[3,4],[1,4]]",
    "cue": "If two endpoints already have the same root, adding the edge creates a cycle.",
    "walkthrough": "The first three edges join all four nodes. The final edge joins nodes already in that component, so return [1,4].",
    "idea": "Process the input edges in order with disjoint sets. The edge whose endpoints already share a root is the last input edge on the only cycle. O(n α(n)) time with path compression and union by size, O(n) space.",
    "go": `func findRedundantConnection(edges [][]int) []int {
	parent, size := make([]int, len(edges)+1), make([]int, len(edges)+1)
	for i := range parent {
		parent[i], size[i] = i, 1
	}
	find := func(node int) int {
		for parent[node] != node {
			parent[node] = parent[parent[node]]
			node = parent[node]
		}
		return node
	}

	for _, edge := range edges {
		a, b := find(edge[0]), find(edge[1])
		if a == b {
			return edge
		}
		if size[a] < size[b] {
			a, b = b, a
		}
		parent[b] = a
		size[a] += size[b]
	}
	return nil
}`
  },
  "number-of-connected-components-in-an-undirected-graph": {
    "prompt": "Count the separate sets of connected vertices.",
    "sample": "n = 5, edges = [[0,4],[4,2],[1,3]]",
    "cue": "Start at n and decrement only when an edge merges two different roots.",
    "walkthrough": "The first two unions create {0,2,4}. The third creates {1,3}, leaving 2 components.",
    "idea": "Start with one component per vertex and decrement only when two different roots merge. With path compression and union by size, time is O(n + E α(n)) and space is O(n).",
    "go": `func countComponents(n int, edges [][]int) int {
	parent, size := make([]int, n), make([]int, n)
	for i := range parent {
		parent[i], size[i] = i, 1
	}
	find := func(node int) int {
		for parent[node] != node {
			parent[node] = parent[parent[node]]
			node = parent[node]
		}
		return node
	}

	components := n
	for _, edge := range edges {
		a, b := find(edge[0]), find(edge[1])
		if a == b {
			continue
		}
		if size[a] < size[b] {
			a, b = b, a
		}
		parent[b] = a
		size[a] += size[b]
		components--
	}
	return components
}`
  },
  "graph-valid-tree": {
    "prompt": "Check whether the undirected edges form one tree.",
    "sample": "n = 4, edges = [[0,1],[1,2],[2,0]]",
    "cue": "A tree must connect every node without ever unioning endpoints already connected.",
    "walkthrough": "Nodes 0, 1, and 2 form a cycle when [2,0] is added, and 3 is isolated. Return false.",
    "idea": "A tree on n vertices has n−1 edges. With that count, any failed union exposes a cycle, and n−1 successful unions prove connectivity. O(n α(n)) time and O(n) space.",
    "go": `func validTree(n int, edges [][]int) bool {
	if n == 0 || len(edges) != n-1 {
		return false
	}
	parent, size := make([]int, n), make([]int, n)
	for i := range parent {
		parent[i], size[i] = i, 1
	}
	find := func(node int) int {
		for parent[node] != node {
			parent[node] = parent[parent[node]]
			node = parent[node]
		}
		return node
	}

	for _, edge := range edges {
		a, b := find(edge[0]), find(edge[1])
		if a == b {
			return false
		}
		if size[a] < size[b] {
			a, b = b, a
		}
		parent[b] = a
		size[a] += size[b]
	}
	return true
}`
  },
  "network-delay-time": {
    "prompt": "Compute when a signal sent from the source reaches the last node. Return −1 if any node is unreachable.",
    "sample": "times = [[1,2,6],[1,3,2],[3,2,1],[2,4,2]], n = 4, source = 1",
    "cue": "The delay is the maximum of the shortest distances from the source, provided every node was reached.",
    "walkthrough": "From 1, reach 3 at time 2 and use 3 to reach 2 at time 3 instead of 6. Node 4 is reached at time 5, the overall delay.",
    "idea": "Dijkstra finalizes reachable nodes by earliest arrival. Skip outdated heap entries, then take the maximum shortest time only if all nodes were reached. O((V + E) log(V + E)) time and O(V + E) space.",
    "go": `import "container/heap"

type arrival struct {
	node, time int
}

type arrivalHeap []arrival

func (h arrivalHeap) Len() int           { return len(h) }
func (h arrivalHeap) Less(i, j int) bool { return h[i].time < h[j].time }
func (h arrivalHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *arrivalHeap) Push(value any)    { *h = append(*h, value.(arrival)) }
func (h *arrivalHeap) Pop() any {
	last := (*h)[len(*h)-1]
	*h = (*h)[:len(*h)-1]
	return last
}

func networkDelayTime(times [][]int, n int, k int) int {
	edges := make([][]arrival, n+1)
	for _, edge := range times {
		edges[edge[0]] = append(edges[edge[0]], arrival{node: edge[1], time: edge[2]})
	}
	distances := make([]int, n+1)
	for node := range distances {
		distances[node] = -1
	}
	distances[k] = 0
	queue := &arrivalHeap{{node: k}}

	for queue.Len() > 0 {
		current := heap.Pop(queue).(arrival)
		if current.time != distances[current.node] {
			continue
		}
		for _, edge := range edges[current.node] {
			next := current.time + edge.time
			if distances[edge.node] == -1 || next < distances[edge.node] {
				distances[edge.node] = next
				heap.Push(queue, arrival{node: edge.node, time: next})
			}
		}
	}

	delay := 0
	for _, distance := range distances[1:] {
		if distance == -1 {
			return -1
		}
		delay = max(delay, distance)
	}
	return delay
}`
  },
  "swim-in-rising-water": {
    "prompt": "Find the earliest time a route connects the top-left and bottom-right cells.",
    "sample": "grid = [[0,3],[1,2]]",
    "cue": "The cost of a route is its highest cell elevation, so minimize that maximum.",
    "walkthrough": "The lower route crosses elevations 0, 1, and 2. The upper route needs elevation 3, so the earliest feasible time is 2.",
    "idea": "Reachability is monotone in time. Binary-search the smallest allowed elevation for which a four-neighbor search reaches the finish. O(n² log(n + 1)) time under the bound that elevations are below n², and O(n²) space.",
    "go": `func swimInWater(grid [][]int) int {
	n := len(grid)
	directions := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	reachable := func(limit int) bool {
		seen := make([]bool, n*n)
		queue := [][2]int{{0, 0}}
		seen[0] = true
		for head := 0; head < len(queue); head++ {
			r, c := queue[head][0], queue[head][1]
			if r == n-1 && c == n-1 {
				return true
			}
			for _, step := range directions {
				nr, nc := r+step[0], c+step[1]
				if nr < 0 || nr >= n || nc < 0 || nc >= n {
					continue
				}
				id := nr*n + nc
				if !seen[id] && grid[nr][nc] <= limit {
					seen[id] = true
					queue = append(queue, [2]int{nr, nc})
				}
			}
		}
		return false
	}

	low := max(grid[0][0], grid[n-1][n-1])
	high := n*n - 1
	for low < high {
		mid := low + (high-low)/2
		if reachable(mid) {
			high = mid
		} else {
			low = mid + 1
		}
	}
	return low
}`
  },
  "cheapest-flights-within-k-stops": {
    "prompt": "Find the least cost from the source to the destination within the stop limit, or return −1 if no such route exists.",
    "sample": "flights = [[0,1,2],[1,2,2],[2,3,2],[0,2,7],[0,3,12]], src = 0, dst = 3, k = 1",
    "cue": "At most k stops means k + 1 flights, so relax from the previous round only.",
    "walkthrough": "The cost-6 chain uses three flights and is invalid. With two flights, 0 → 2 → 3 costs 9, which beats the direct flight at 12.",
    "idea": "Track the best prices with at most one more flight per round. Read only the previous round so a cheap multi-edge chain cannot break the stop limit. O((k + 1)(V + E)) time and O(V) space.",
    "go": `func findCheapestPrice(n int, flights [][]int, src int, dst int, k int) int {
	const infinity = int(^uint(0) >> 1)
	prices := make([]int, n)
	for city := range prices {
		prices[city] = infinity
	}
	prices[src] = 0

	for used := 0; used <= k; used++ {
		next := append([]int(nil), prices...)
		for _, flight := range flights {
			from, to, cost := flight[0], flight[1], flight[2]
			if prices[from] == infinity {
				continue
			}
			next[to] = min(next[to], prices[from]+cost)
		}
		prices = next
	}

	if prices[dst] == infinity {
		return -1
	}
	return prices[dst]
}`
  },
  "min-cost-to-connect-all-points": {
    "prompt": "Connect the points with minimum total Manhattan distance.",
    "sample": "points = [[0,0],[1,1],[4,1]]",
    "cue": "Keep adding the least expensive link from the current tree to a point outside it.",
    "walkthrough": "The first link costs 2 from [0,0] to [1,1]. The cheapest link to [4,1] then costs 3, for a total of 5.",
    "idea": "Use dense Prim. Keep each outside point's cheapest Manhattan link into the current tree, then add the point with the cheapest link. O(n²) time and O(n) space without storing all pairs.",
    "go": `func minCostConnectPoints(points [][]int) int {
	n := len(points)
	inTree := make([]bool, n)
	cheapest := make([]int, n)
	for i := 1; i < n; i++ {
		cheapest[i] = int(^uint(0) >> 1)
	}
	abs := func(x int) int {
		if x < 0 {
			return -x
		}
		return x
	}

	total := 0
	for added := 0; added < n; added++ {
		next := -1
		for i, distance := range cheapest {
			if !inTree[i] && (next == -1 || distance < cheapest[next]) {
				next = i
			}
		}
		inTree[next] = true
		total += cheapest[next]
		for i, point := range points {
			if inTree[i] {
				continue
			}
			distance := abs(point[0]-points[next][0]) + abs(point[1]-points[next][1])
			cheapest[i] = min(cheapest[i], distance)
		}
	}
	return total
}`
  },
  "reconstruct-itinerary": {
    "prompt": "Use every ticket once to build the lexicographically first route from JFK.",
    "sample": "tickets = [[\"JFK\",\"BOS\"],[\"JFK\",\"ATL\"],[\"ATL\",\"JFK\"]]",
    "cue": "Explore outgoing tickets in lexical order and append airports when they run out of edges.",
    "walkthrough": "Take ATL first and return to JFK before taking the BOS ticket. Backtracking and reversing the airport list yields [\"JFK\",\"ATL\",\"JFK\",\"BOS\"].",
    "idea": "Use Hierholzer's algorithm. Consume the smallest remaining destination first, preserving duplicate tickets. Append an airport after all outgoing tickets are used and reverse the completed route. O(E log E) time and O(E) space.",
    "go": `import "sort"

func findItinerary(tickets [][]string) []string {
	outgoing := make(map[string][]string)
	for _, ticket := range tickets {
		outgoing[ticket[0]] = append(outgoing[ticket[0]], ticket[1])
	}
	for _, destinations := range outgoing {
		sort.Sort(sort.Reverse(sort.StringSlice(destinations)))
	}

	stack := []string{"JFK"}
	route := make([]string, 0, len(tickets)+1)
	for len(stack) > 0 {
		origin := stack[len(stack)-1]
		choices := outgoing[origin]
		if len(choices) == 0 {
			route = append(route, origin)
			stack = stack[:len(stack)-1]
		} else {
			outgoing[origin] = choices[:len(choices)-1]
			stack = append(stack, choices[len(choices)-1])
		}
	}
	for l, r := 0, len(route)-1; l < r; l, r = l+1, r-1 {
		route[l], route[r] = route[r], route[l]
	}
	return route
}`
  },
  "climbing-stairs": {
    "prompt": "Count the ways to reach step n by taking one or two steps.",
    "sample": "n = 4",
    "cue": "Every climb to n ends with a move from n − 1 or n − 2.",
    "walkthrough": "Start with 1 and 2 ways for steps 1 and 2. Steps 3 and 4 then have 3 and 5 ways, so return 5.",
    "idea": "The ways to reach a step are the ways to reach either of its two predecessors. Roll the two counts forward from the empty climb and one-step climb. O(n) time, O(1) space.",
    "go": `func climbStairs(n int) int {
	previous, current := 1, 1
	for step := 2; step <= n; step++ {
		previous, current = current, previous+current
	}
	return current
}`
  },
  "min-cost-climbing-stairs": {
    "prompt": "Find the cheapest way to reach the top, starting at step 0 or 1.",
    "sample": "cost = [3,9,2,4]",
    "cue": "To reach step i, compare arriving from i−1 after paying for step i−1 with arriving from i−2 after paying for step i−2.",
    "walkthrough": "Start at step 0, then jump to step 2 and to the top. Paying 3 + 2 gives the minimum cost 5.",
    "idea": "Track the minimum cost to reach a position before paying to leave it. The top is just past the last paid step, and reaching either starting position costs zero. O(n) time, O(1) space.",
    "go": `func minCostClimbingStairs(cost []int) int {
	twoBack, oneBack := 0, 0
	for position := 2; position <= len(cost); position++ {
		next := min(oneBack+cost[position-1], twoBack+cost[position-2])
		twoBack, oneBack = oneBack, next
	}
	return oneBack
}`
  },
  "house-robber": {
    "prompt": "Choose nonadjacent houses to maximize the cash collected.",
    "sample": "nums = [4,2,7,6]",
    "cue": "At each house, choose between skipping it and taking it with the best total two houses back.",
    "walkthrough": "The best prefix totals are 4, 4, 11, and 11. Taking houses 0 and 2 gives 4 + 7 = 11.",
    "idea": "At each prefix, skipping keeps the previous optimum. Robbing the current house adds its value to the best prefix two houses back. O(n) time, O(1) space.",
    "go": `func rob(nums []int) int {
	twoBack, oneBack := 0, 0
	for _, cash := range nums {
		twoBack, oneBack = oneBack, max(oneBack, twoBack+cash)
	}
	return oneBack
}`
  },
  "house-robber-ii": {
    "prompt": "Maximize the cash collected when the first and last houses are neighbors.",
    "sample": "nums = [5,1,1,5]",
    "cue": "Solve two linear cases, one without the first house and one without the last.",
    "walkthrough": "The two 5s cannot both be chosen because they touch around the circle. Each linear case can pair one of them with a nonadjacent 1, giving 6.",
    "idea": "The first and last houses are adjacent. Compare the two linear optimums, one excluding each endpoint. Handle one house before taking the slices. O(n) time, O(1) auxiliary space.",
    "go": `func rob(nums []int) int {
	if len(nums) == 1 {
		return nums[0]
	}
	line := func(houses []int) int {
		twoBack, oneBack := 0, 0
		for _, cash := range houses {
			twoBack, oneBack = oneBack, max(oneBack, twoBack+cash)
		}
		return oneBack
	}
	return max(line(nums[:len(nums)-1]), line(nums[1:]))
}`
  },
  "decode-ways": {
    "prompt": "Count the parses of the digit string into letter codes 1 through 26.",
    "sample": "s = \"1210\"",
    "cue": "A leading zero cannot stand alone, and a two-digit chunk must lie between 10 and 26.",
    "walkthrough": "The last two digits must be decoded as 10. The prefix \"12\" can split into 1 and 2 or stay as 12, giving 2 decodings.",
    "idea": "A nonzero digit extends the previous prefix. A pair between 10 and 26 extends the prefix two places back. Invalid zeroes supply neither transition. O(n) time, O(1) space.",
    "go": `func numDecodings(s string) int {
	twoBack, oneBack := 0, 1
	for i := range s {
		ways := 0
		if s[i] != '0' {
			ways = oneBack
		}
		if i > 0 && (s[i-1] == '1' || (s[i-1] == '2' && s[i] <= '6')) {
			ways += twoBack
		}
		twoBack, oneBack = oneBack, ways
	}
	return oneBack
}`
  },
  "coin-change": {
    "prompt": "Find the fewest coins needed to make the amount, with unlimited coins of each denomination. Return −1 if the amount cannot be made.",
    "sample": "coins = [3,4,6], amount = 8",
    "cue": "For each amount, try every coin against a smaller reachable amount.",
    "walkthrough": "Taking 6 leaves a remainder of 2 that cannot be made. Two 4s make 8 and no single coin does, so the minimum is 2.",
    "idea": "For every total, try each coin as the last coin. An impossible total uses a sentinel larger than any possible coin count. Time O(amount × number of denominations), space O(amount).",
    "go": `func coinChange(coins []int, amount int) int {
	impossible := amount + 1
	fewest := make([]int, amount+1)
	for total := 1; total <= amount; total++ {
		fewest[total] = impossible
		for _, coin := range coins {
			if coin <= total {
				fewest[total] = min(fewest[total], 1+fewest[total-coin])
			}
		}
	}

	if fewest[amount] == impossible {
		return -1
	}
	return fewest[amount]
}`
  },
  "maximum-product-subarray": {
    "prompt": "Find the largest product of a contiguous, nonempty slice.",
    "sample": "nums = [-3,2,-4,0,5]",
    "cue": "Keep both the highest and lowest products ending here because a negative can swap them.",
    "walkthrough": "The product −6 ending at 2 becomes 24 when multiplied by −4. Zero ends that run and the last 5 is smaller, so return 24.",
    "idea": "Track both extremes for subarrays ending at the current element. A negative factor swaps their roles, and starting fresh at the current number handles zeroes and restarts. O(n) time, O(1) space.",
    "go": `func maxProduct(nums []int) int {
	highest, lowest, best := nums[0], nums[0], nums[0]
	for _, value := range nums[1:] {
		if value < 0 {
			highest, lowest = lowest, highest
		}
		highest = max(value, highest*value)
		lowest = min(value, lowest*value)
		best = max(best, highest)
	}
	return best
}`
  },
  "word-break": {
    "prompt": "Decide whether the string can be split into words from the dictionary.",
    "sample": "s = \"redbluejay\", words = [\"red\",\"blue\",\"bluejay\",\"jay\"]",
    "cue": "Mark a prefix reachable only when a dictionary word extends a previously reachable prefix.",
    "walkthrough": "\"red\" marks position 3 as reachable. Appending \"bluejay\" from there reaches the end, so return true.",
    "idea": "Let reachable[i] mean the prefix ending before i can be segmented. Only extend a reachable position with a matching dictionary word. O(n × total dictionary characters) worst-case time and O(n) extra space.",
    "go": `import "strings"

func wordBreak(s string, wordDict []string) bool {
	reachable := make([]bool, len(s)+1)
	reachable[0] = true
	for i := 0; i < len(s); i++ {
		if !reachable[i] {
			continue
		}
		for _, word := range wordDict {
			if strings.HasPrefix(s[i:], word) {
				reachable[i+len(word)] = true
			}
		}
	}
	return reachable[len(s)]
}`
  },
  "longest-increasing-subsequence": {
    "prompt": "Find how many elements can be kept in a strictly increasing subsequence.",
    "sample": "nums = [6,1,4,2,5,3]",
    "cue": "For each length, keep the smallest possible tail so later values have room to extend it.",
    "walkthrough": "The tails progress through [6], [1], [1,4], and [1,2]. After 5 and 3 they are [1,2,3], so the maximum length is 3.",
    "idea": "Keep the smallest possible tail for each subsequence length. Replace the first tail at least as large as the current value so equal elements never extend the answer. O(n log n) time and O(n) space.",
    "go": `import "sort"

func lengthOfLIS(nums []int) int {
	tails := make([]int, 0, len(nums))
	for _, value := range nums {
		i := sort.SearchInts(tails, value)
		if i == len(tails) {
			tails = append(tails, value)
		} else {
			tails[i] = value
		}
	}
	return len(tails)
}`
  },
  "partition-equal-subset-sum": {
    "prompt": "Decide whether the numbers can be divided into two groups with equal sums.",
    "sample": "nums = [2,3,7,8]",
    "cue": "The whole sum must be even and a reachable subset must hit exactly half of it.",
    "walkthrough": "Half of 20 is 10. The subset [2,8] reaches 10, leaving [3,7] with the same sum, so return true.",
    "idea": "Reduce to finding a subset with half the total. Update the reachable sums in descending order so each input entry is used at most once. O(n × S) time and O(S) space for S equal to half the total.",
    "go": `func canPartition(nums []int) bool {
	total := 0
	for _, value := range nums {
		total += value
	}
	if total%2 != 0 {
		return false
	}

	target := total / 2
	reachable := make([]bool, target+1)
	reachable[0] = true
	for _, value := range nums {
		for sum := target; sum >= value; sum-- {
			reachable[sum] = reachable[sum] || reachable[sum-value]
		}
	}
	return reachable[target]
}`
  },
  "unique-paths": {
    "prompt": "Count the routes from the upper-left corner to the lower-right using only right and down moves.",
    "sample": "rows = 2, columns = 4",
    "cue": "Every interior cell receives routes from its top and left neighbors.",
    "walkthrough": "The top row has one route per cell. The second row builds up 1, 2, 3, and 4 routes, so return 4.",
    "idea": "Initialize the top row with one path per cell. In each later row, add the current row's left count to the old count from above. O(m × n) time and O(n) space for n columns.",
    "go": `func uniquePaths(m int, n int) int {
	paths := make([]int, n)
	for c := range paths {
		paths[c] = 1
	}
	for r := 1; r < m; r++ {
		for c := 1; c < n; c++ {
			paths[c] += paths[c-1]
		}
	}
	return paths[n-1]
}`
  },
  "longest-common-subsequence": {
    "prompt": "Find the length of the longest subsequence shared by both strings.",
    "sample": "first = \"cabd\", second = \"abdc\"",
    "cue": "On a match, extend the diagonal state. On a mismatch, skip one character from either side.",
    "walkthrough": "The two strings share \"abd\" in order. A four-letter match would require the whole strings to agree, so return 3.",
    "idea": "On a match, extend the previous row's diagonal. Otherwise take the better state from the previous row or the current row's left. Save the old diagonal before overwriting. O(m × n) time and O(min(m,n)) space.",
    "go": `func longestCommonSubsequence(text1 string, text2 string) int {
	if len(text1) < len(text2) {
		text1, text2 = text2, text1
	}
	lengths := make([]int, len(text2)+1)
	for i := range text1 {
		diagonal := 0
		for j := 1; j <= len(text2); j++ {
			above := lengths[j]
			if text1[i] == text2[j-1] {
				lengths[j] = diagonal + 1
			} else {
				lengths[j] = max(lengths[j], lengths[j-1])
			}
			diagonal = above
		}
	}
	return lengths[len(text2)]
}`
  },
  "best-time-to-buy-and-sell-stock-with-cooldown": {
    "prompt": "Maximize stock profit when you must wait one day after selling before buying again.",
    "sample": "prices = [1,4,0,2,5]",
    "cue": "Track holding, just sold, and free to buy as separate states.",
    "walkthrough": "Buy at 1 and sell at 4, then cool down on the day priced 0. Buy at 2 and sell at 5 for another 3, yielding a maximum profit of 6.",
    "idea": "Track profit while holding, just sold today, or resting. A purchase comes only from yesterday's rest state, so a sale always forces a cooldown day. O(n) time, O(1) space.",
    "go": `func maxProfit(prices []int) int {
	if len(prices) == 0 {
		return 0
	}
	holding, sold, resting := -prices[0], -1, 0
	for _, price := range prices[1:] {
		holding, sold, resting = max(holding, resting-price), holding+price, max(resting, sold)
	}
	return max(resting, sold)
}`
  },
  "coin-change-ii": {
    "prompt": "Count the distinct coin combinations that make the amount.",
    "sample": "coins = [1,2,5], amount = 6",
    "cue": "Process one denomination before moving to the next so reordering the same coins does not create new combinations.",
    "walkthrough": "Without a 5, use zero through three coins of value 2 and fill the rest with 1s. The extra combination 5 + 1 gives 5 in total.",
    "idea": "Process one denomination at a time in ascending total order. The update counts combinations with repeated uses of that denomination, with no permutations. O(amount × number of denominations) time, O(amount) space.",
    "go": `func change(amount int, coins []int) int {
	// Cap intermediate counts above the guaranteed answer range.
	const capCount = int64(1) << 31
	ways := make([]int64, amount+1)
	ways[0] = 1
	for _, coin := range coins {
		for total := coin; total <= amount; total++ {
			ways[total] = min(capCount, ways[total]+ways[total-coin])
		}
	}
	return int(ways[amount])
}`
  },
  "target-sum": {
    "prompt": "Count sign assignments that turn the numbers into the target sum.",
    "sample": "nums = [2,1,1], target = 2",
    "cue": "At each position, branch on adding or subtracting and count how many ways reach each sum.",
    "walkthrough": "The 2 must be positive. The two 1s must cancel and either 1 can carry the minus sign, so there are 2 assignments.",
    "idea": "For each value, build the next map of signed sums from the previous map. A zero supplies two distinct choices that land in the same bucket. O(n × (S + 1)) time and O(S + 1) space for S equal to the total of the nonnegative values.",
    "go": `func findTargetSumWays(nums []int, target int) int {
	ways := map[int]int{0: 1}
	for _, value := range nums {
		next := make(map[int]int)
		for sum, count := range ways {
			next[sum+value] += count
			next[sum-value] += count
		}
		ways = next
	}
	return ways[target]
}`
  },
  "interleaving-string": {
    "prompt": "Check whether the target weaves together the two source strings without reordering either source.",
    "sample": "first = \"ab\", second = \"ac\", target = \"acab\"",
    "cue": "A state records how many characters have been consumed from each source.",
    "walkthrough": "Taking the first \"a\" from \"ab\" blocks the next \"c\". Take \"ac\" from the second source, then \"ab\" from the first, so return true.",
    "idea": "A prefix of the target is possible if it extends a possible state with the next matching character from either source. Fill left to right so each update has the previous row and current left cell. O(m × n + m + n) time, O(n) space.",
    "go": `func isInterleave(s1 string, s2 string, s3 string) bool {
	if len(s1)+len(s2) != len(s3) {
		return false
	}
	possible := make([]bool, len(s2)+1)
	possible[0] = true
	for j := 1; j <= len(s2); j++ {
		possible[j] = possible[j-1] && s2[j-1] == s3[j-1]
	}
	for i := 1; i <= len(s1); i++ {
		possible[0] = possible[0] && s1[i-1] == s3[i-1]
		for j := 1; j <= len(s2); j++ {
			next := s3[i+j-1]
			possible[j] = (possible[j] && s1[i-1] == next) ||
				(possible[j-1] && s2[j-1] == next)
		}
	}
	return possible[len(s2)]
}`
  },
  "longest-increasing-path-in-a-matrix": {
    "prompt": "Find the length of the longest strictly increasing path using side-adjacent cells.",
    "sample": "matrix = [[8,3],[7,5]]",
    "cue": "Cache the best path beginning at each cell. Strict increases rule out cycles.",
    "walkthrough": "Start at 3, move down to 5, left to 7, and up to 8. This visits all four cells, so the maximum length is 4.",
    "idea": "Memoize the longest path starting at each cell. Recursion visits only larger neighbors, so there are no cycles. O(rows × cols) time and space, including the recursion stack.",
    "go": `func longestIncreasingPath(matrix [][]int) int {
	rows, cols := len(matrix), len(matrix[0])
	lengths := make([]int, rows*cols)
	directions := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	var from func(int, int) int
	from = func(r, c int) int {
		id := r*cols + c
		if lengths[id] != 0 {
			return lengths[id]
		}
		best := 1
		for _, step := range directions {
			nr, nc := r+step[0], c+step[1]
			if nr >= 0 && nr < rows && nc >= 0 && nc < cols && matrix[nr][nc] > matrix[r][c] {
				best = max(best, 1+from(nr, nc))
			}
		}
		lengths[id] = best
		return best
	}

	longest := 0
	for r, row := range matrix {
		for c := range row {
			longest = max(longest, from(r, c))
		}
	}
	return longest
}`
  },
  "distinct-subsequences": {
    "prompt": "Count how many ways to delete characters from the source to form the target.",
    "sample": "source = \"ababa\", target = \"aba\"",
    "cue": "Skip a source character, or use it when it matches the next required character.",
    "walkthrough": "The matching index triples are (0,1,2), (0,1,4), (0,3,4), and (2,3,4). The answer is 4.",
    "idea": "Scan the source left to right and update target prefixes right to left. This uses each source character at most once per subsequence. O(m × n) time and O(n) space.",
    "go": `func numDistinct(s string, t string) int {
	// Cap intermediate counts above the guaranteed answer range.
	const capCount = int64(1) << 31
	ways := make([]int64, len(t)+1)
	ways[0] = 1
	for i := range s {
		for j := len(t); j > 0; j-- {
			if s[i] == t[j-1] {
				ways[j] = min(capCount, ways[j]+ways[j-1])
			}
		}
	}
	return int(ways[len(t)])
}`
  },
  "edit-distance": {
    "prompt": "Find the fewest single-character insertions, deletions, or replacements needed to transform the first word.",
    "sample": "first = \"cape\", second = \"cat\"",
    "cue": "Match equal characters at zero cost. Otherwise add one to the best neighboring edit state.",
    "walkthrough": "Keep \"ca\", replace \"p\" with \"t\", and delete \"e\". The length and the mismatch require two edits, so return 2.",
    "idea": "Initialize the cost to or from an empty prefix. At a mismatch take one plus the best insertion, deletion, or replacement predecessor. Carry the previous row's diagonal while updating. O(m × n + m + n) time and O(n) space.",
    "go": `func minDistance(word1 string, word2 string) int {
	distance := make([]int, len(word2)+1)
	for j := range distance {
		distance[j] = j
	}
	for i := 1; i <= len(word1); i++ {
		diagonal := distance[0]
		distance[0] = i
		for j := 1; j <= len(word2); j++ {
			above := distance[j]
			if word1[i-1] == word2[j-1] {
				distance[j] = diagonal
			} else {
				distance[j] = 1 + min(distance[j-1], above, diagonal)
			}
			diagonal = above
		}
	}
	return distance[len(word2)]
}`
  },
  "regular-expression-matching": {
    "prompt": "Decide whether the whole string matches a pattern with dot and star.",
    "sample": "s = \"bcc\", pattern = \"bc*\"",
    "cue": "A star can skip its preceding token or consume a matching character and stay on that token.",
    "walkthrough": "Match the initial \"b\", let \"c*\" consume both \"c\" characters, and then finish it with zero more. Both strings end together, so return true.",
    "idea": "Match suffixes from the end toward the front. For a starred token, either skip both pattern characters or consume one matching input character and keep the starred token active. Time and space O((m + 1)(n + 1)).",
    "go": `func isMatch(s string, p string) bool {
	rows, cols := len(s)+1, len(p)+1
	matching := make([][]bool, rows)
	for i := range matching {
		matching[i] = make([]bool, cols)
	}
	matching[len(s)][len(p)] = true

	for i := len(s); i >= 0; i-- {
		for j := len(p) - 1; j >= 0; j-- {
			first := i < len(s) && (p[j] == '.' || p[j] == s[i])
			if j+1 < len(p) && p[j+1] == '*' {
				matching[i][j] = matching[i][j+2] || (first && matching[i+1][j])
			} else {
				matching[i][j] = first && matching[i+1][j+1]
			}
		}
	}
	return matching[0][0]
}`
  },
  "longest-palindromic-substring": {
    "prompt": "Find a longest contiguous palindrome in the string.",
    "sample": "s = \"taxa\"",
    "cue": "Check odd and even centers and expand while the mirrored letters agree.",
    "walkthrough": "Centering on \"x\" matches the two \"a\" characters on either side. Expansion stops at the right edge, so the longest palindrome is \"axa\".",
    "idea": "Expand around every single-character center and every gap. Keep the longest matching interval discovered. O(n²) time and O(1) extra space.",
    "go": `func longestPalindrome(s string) string {
	start, end := 0, 0
	expand := func(left, right int) {
		for left >= 0 && right < len(s) && s[left] == s[right] {
			if right-left+1 > end-start {
				start, end = left, right+1
			}
			left--
			right++
		}
	}
	for center := range s {
		expand(center, center)
		expand(center, center+1)
	}
	return s[start:end]
}`
  },
  "palindromic-substrings": {
    "prompt": "Count every palindromic substring, including repeated text at different positions.",
    "sample": "s = \"aabaa\"",
    "cue": "Each successful expansion around a character or gap contributes one substring.",
    "walkthrough": "There are five single letters, two occurrences of \"aa\", one \"aba\", and the whole \"aabaa\". The total is 9.",
    "idea": "Every palindromic interval has one center. Count each successful expansion from every character and every gap. O(n²) time, O(1) extra space.",
    "go": `func countSubstrings(s string) int {
	expand := func(left, right int) int {
		count := 0
		for left >= 0 && right < len(s) && s[left] == s[right] {
			count++
			left--
			right++
		}
		return count
	}

	total := 0
	for center := range s {
		total += expand(center, center) + expand(center, center+1)
	}
	return total
}`
  },
  "burst-balloons": {
    "prompt": "Return the maximum total coins earned by bursting every balloon.",
    "sample": "nums = [2,5,3]",
    "cue": "Choose the last balloon in each open interval. Its two boundary neighbors then stay fixed.",
    "walkthrough": "Burst 5 first for 30, then 2 for 6, then 3 for 3. Comparing final balloons 2, 5, and 3 gives totals 38, 30, and 39, so return 39.",
    "idea": "Pad the input with 1s. For each open interval, try each interior balloon as the last to burst. The surviving boundary values stay fixed, and two smaller interval totals account for the earlier bursts. O(n³) time and O(n²) space.",
    "go": `func maxCoins(nums []int) int {
	values := make([]int, len(nums)+2)
	copy(values[1:], nums)
	values[0], values[len(values)-1] = 1, 1
	coins := make([][]int, len(values))
	for i := range coins {
		coins[i] = make([]int, len(values))
	}

	for gap := 2; gap < len(values); gap++ {
		for left := 0; left+gap < len(values); left++ {
			right := left + gap
			for last := left + 1; last < right; last++ {
				gain := values[left]*values[last]*values[right] + coins[left][last] + coins[last][right]
				coins[left][right] = max(coins[left][right], gain)
			}
		}
	}
	return coins[0][len(values)-1]
}`
  },
  "best-time-to-buy-and-sell-stock": {
    "prompt": "Find the maximum profit from one buy followed by one sell.",
    "sample": "prices = [8,3,5,2,9]",
    "cue": "At each price, compare against the lowest price seen earlier.",
    "walkthrough": "The low drops from 3 to 2 before the final price of 9. Buying at 2 and selling at 9 yields the best profit of 7.",
    "idea": "Track the cheapest earlier price. For each day, try selling at today’s price before updating the minimum. If every sale loses money, return zero. Time O(n) and space O(1).",
    "go": `func maxProfit(prices []int) int {
	cheapest, profit := prices[0], 0
	for _, price := range prices[1:] {
		profit = max(profit, price-cheapest)
		cheapest = min(cheapest, price)
	}
	return profit
}`
  },
  "maximum-subarray": {
    "prompt": "Find the maximum sum of a contiguous nonempty slice.",
    "sample": "nums = [-4,6,-2,3,-5]",
    "cue": "If the running sum becomes negative, starting fresh is better than carrying it forward.",
    "walkthrough": "Drop −4, then extend from 6 through −2 and 3, reaching 7. The final −5 reduces the sum, so the best is 7.",
    "idea": "At each value, choose whether to extend the previous subarray or start a new one. Track the best sum separately. Initialize both sums to the first value to handle all-negative inputs. Time O(n) and space O(1).",
    "go": `func maxSubArray(nums []int) int {
	ending, best := nums[0], nums[0]
	for _, value := range nums[1:] {
		ending = max(value, ending+value)
		best = max(best, ending)
	}
	return best
}`
  },
  "jump-game": {
    "prompt": "Decide whether the final index is reachable using the jump lengths.",
    "sample": "nums = [2,1,0,1]",
    "cue": "Track the furthest reachable index and stop when the current index is beyond it.",
    "walkthrough": "Position 0 reaches index 2. Positions 1 and 2 cannot extend the reach, so index 3 is unreachable and the answer is false.",
    "idea": "Maintain the furthest index reachable from the prefix scanned so far. Only an index within that boundary can extend it. Time O(n) and space O(1).",
    "go": `func canJump(nums []int) bool {
	furthest := 0
	for i, jump := range nums {
		if i > furthest {
			return false
		}
		furthest = max(furthest, i+jump)
	}
	return true
}`
  },
  "jump-game-ii": {
    "prompt": "Find the fewest jumps to the final index, which is guaranteed to be reachable.",
    "sample": "nums = [2,3,1,2,1,1]",
    "cue": "Scan all indices reachable in the current number of jumps before committing to the next jump.",
    "walkthrough": "One jump reaches index 2 at best, and a second reaches at most index 4. Three suffice via 0 → 1 → 4 → 5, so return 3.",
    "idea": "Treat the indices reachable with a given number of jumps as one layer. Scan that layer to compute the next layer’s furthest endpoint. Stop at the last index without opening another layer. Time O(n) and space O(1).",
    "go": `func jump(nums []int) int {
	jumps, end, nextEnd := 0, 0, 0
	for i := 0; i < len(nums)-1; i++ {
		nextEnd = max(nextEnd, i+nums[i])
		if i == end {
			jumps++
			end = nextEnd
		}
	}
	return jumps
}`
  },
  "gas-station": {
    "prompt": "Return the starting station for one full lap with an empty tank, or −1 if no station works.",
    "sample": "gas = [2,1,4], cost = [3,2,2]",
    "cue": "If starting somewhere runs the tank below zero, skip that entire failed stretch as a candidate.",
    "walkthrough": "Stations 0 and 1 each start with a deficit. Starting at 2 leaves 2 units after its leg, then the next legs use 1 each, so return 2.",
    "idea": "A negative total makes the lap impossible. When the running balance from a candidate goes negative, none of the stations in that stretch can be a valid start. Restart just after the failure. Time O(n) and space O(1).",
    "go": `func canCompleteCircuit(gas []int, cost []int) int {
	start, tank, total := 0, 0, 0
	for i, fuel := range gas {
		net := fuel - cost[i]
		total += net
		tank += net
		if tank < 0 {
			start = i + 1
			tank = 0
		}
	}
	if total < 0 {
		return -1
	}
	return start
}`
  },
  "hand-of-straights": {
    "prompt": "Decide whether all cards can form groups of consecutive values of the given size.",
    "sample": "hand = [2,3,3,4,4,5], group size = 3",
    "cue": "The smallest unused card must begin a group, so spend a copy of each following value.",
    "walkthrough": "Start with 2 and remove [2,3,4]. The remaining cards form [3,4,5], so return true.",
    "idea": "The smallest unused card has no smaller partner, so it must start its group. Open as many groups as there are copies of that value, and deduct those copies from every required successor. Time O(n log n) and space O(n).",
    "go": `import "sort"

func isNStraightHand(hand []int, groupSize int) bool {
	if len(hand)%groupSize != 0 {
		return false
	}

	count := make(map[int]int)
	for _, value := range hand {
		count[value]++
	}
	sort.Ints(hand)
	for _, first := range hand {
		groups := count[first]
		if groups == 0 {
			continue
		}
		for value := first; value < first+groupSize; value++ {
			if count[value] < groups {
				return false
			}
			count[value] -= groups
		}
	}
	return true
}`
  },
  "merge-triplets-to-form-target-triplet": {
    "prompt": "Decide whether coordinatewise maximums of selected triplets can build the target.",
    "sample": "triplets = [[3,1,2],[2,4,1],[4,2,2]], target = [3,4,2]",
    "cue": "Discard any triplet that overshoots a target coordinate, then look for an exact match in each position.",
    "walkthrough": "Reject [4,2,2] because 4 overshoots the first position. Taking the maximum of the two remaining triplets gives [3,4,2], so return true.",
    "idea": "A triplet that exceeds the target in any coordinate can never be used, since a maximum cannot lower it later. Among the remaining triplets, every coordinate must hit its target at least once. Time O(n) and space O(1).",
    "go": `func mergeTriplets(triplets [][]int, target []int) bool {
	var matched [3]bool
	for _, triplet := range triplets {
		if triplet[0] > target[0] || triplet[1] > target[1] || triplet[2] > target[2] {
			continue
		}
		for i := range matched {
			matched[i] = matched[i] || triplet[i] == target[i]
		}
	}
	return matched[0] && matched[1] && matched[2]
}`
  },
  "partition-labels": {
    "prompt": "Split the string into as many pieces as possible without sharing any letter between pieces.",
    "sample": "s = \"abacddce\"",
    "cue": "A piece cannot end before the last occurrence of any letter already in it.",
    "walkthrough": "The first \"a\" keeps the first part open through \"aba\". Then \"c\" keeps the next part open through \"cddc\", leaving \"e\", so return [3,4,1].",
    "idea": "Precompute each letter’s final index. Extend the current partition to the furthest final index required by its letters. Close it as soon as the scan reaches that endpoint. Time O(n) and auxiliary space O(1) for lowercase English letters.",
    "go": `func partitionLabels(s string) []int {
	var last [26]int
	for i := 0; i < len(s); i++ {
		last[s[i]-'a'] = i
	}

	var lengths []int
	start, end := 0, 0
	for i := 0; i < len(s); i++ {
		end = max(end, last[s[i]-'a'])
		if i == end {
			lengths = append(lengths, end-start+1)
			start = i + 1
		}
	}
	return lengths
}`
  },
  "valid-parenthesis-string": {
    "prompt": "Decide whether the brackets balance when each star may act as an opening bracket, a closing bracket, or nothing.",
    "sample": "s = \"(*())\"",
    "cue": "Keep a lower and upper bound on how many opening brackets may still be unmatched.",
    "walkthrough": "The possible unmatched counts range from 0 to 1 at the end. Zero is attainable by treating the star as empty, leaving \"(())\", so return true.",
    "idea": "Track the smallest and largest feasible open counts after each prefix. A negative maximum means every assignment closes too early. Clamp the minimum to zero, and accept if zero remains feasible at the end. Time O(n) and space O(1).",
    "go": `func checkValidString(s string) bool {
	low, high := 0, 0
	for _, token := range s {
		switch token {
		case '(':
			low++
			high++
		case ')':
			low--
			high--
		case '*':
			low--
			high++
		}
		if high < 0 {
			return false
		}
		low = max(low, 0)
	}
	return low == 0
}`
  },
  "insert-interval": {
    "prompt": "Insert the new range into the sorted disjoint ranges and merge overlaps.",
    "sample": "intervals = [[1,2],[5,6],[9,11]], new = [2,9]",
    "cue": "Skip ranges entirely to the left and expand the inserted range across every range it touches.",
    "walkthrough": "The new range touches [1,2] and [9,11] and covers [5,6]. All four combine into [[1,11]].",
    "idea": "Copy intervals ending strictly before the new interval starts. Widen the pending interval across all overlaps, including equal endpoints, then append the untouched suffix. Time O(n) and auxiliary space O(1) apart from the returned slice.",
    "go": `func insert(intervals [][]int, newInterval []int) [][]int {
	start, end := newInterval[0], newInterval[1]
	result := make([][]int, 0, len(intervals)+1)
	i := 0
	for i < len(intervals) && intervals[i][1] < start {
		result = append(result, intervals[i])
		i++
	}
	for i < len(intervals) && intervals[i][0] <= end {
		start = min(start, intervals[i][0])
		end = max(end, intervals[i][1])
		i++
	}
	result = append(result, []int{start, end})
	return append(result, intervals[i:]...)
}`
  },
  "merge-intervals": {
    "prompt": "Combine all overlapping ranges.",
    "sample": "intervals = [[2,5],[1,3],[7,8],[8,10]]",
    "cue": "Sort by start and merge while the next start is at most the current end.",
    "walkthrough": "After sorting, [1,3] meets [2,5], and [7,8] touches [8,10]. The merged ranges are [[1,5],[7,10]].",
    "idea": "Sort by the starting endpoint. Only the last merged interval can overlap the next interval in that order. Extend it for inclusive overlap, or start a new merged interval. Time O(n log n), with O(n) result space.",
    "go": `import "sort"

func merge(intervals [][]int) [][]int {
	sort.Slice(intervals, func(i, j int) bool {
		return intervals[i][0] < intervals[j][0]
	})

	result := make([][]int, 0, len(intervals))
	for _, interval := range intervals {
		if len(result) == 0 || interval[0] > result[len(result)-1][1] {
			result = append(result, []int{interval[0], interval[1]})
		} else {
			last := result[len(result)-1]
			last[1] = max(last[1], interval[1])
		}
	}
	return result
}`
  },
  "non-overlapping-intervals": {
    "prompt": "Find the fewest ranges to remove so none overlap.",
    "sample": "intervals = [[1,5],[2,3],[3,6],[6,8]]",
    "cue": "Keep the range that ends earliest so the remaining choices have the most room.",
    "walkthrough": "Keep [2,3], then [3,6], then [6,8]. Those ranges only touch at endpoints, so removing [1,5] is enough and the answer is 1.",
    "idea": "Sort by finish time and keep the first compatible interval at each step. The earliest finish leaves at least as much room as any alternative. Endpoint contact is allowed. Time O(n log n), plus the sorting stack.",
    "go": `import "sort"

func eraseOverlapIntervals(intervals [][]int) int {
	sort.Slice(intervals, func(i, j int) bool {
		return intervals[i][1] < intervals[j][1]
	})

	kept, end := 0, 0
	for _, interval := range intervals {
		if kept == 0 || interval[0] >= end {
			end = interval[1]
			kept++
		}
	}
	return len(intervals) - kept
}`
  },
  "meeting-rooms": {
    "prompt": "Check whether all meetings can be attended without overlap.",
    "sample": "meetings = [[2,4],[4,6],[5,7]]",
    "cue": "After sorting by start, a meeting conflicts if it starts before the previous one ends.",
    "walkthrough": "The first two meet at time 4 without conflict. The third starts at 5 before the second ends at 6, so return false.",
    "idea": "Sort the meeting pairs by start time, then look for any start before the previous end. A meeting starting at the previous end does not conflict. Time O(n log n), plus the sorting stack.",
    "go": `import "sort"

// Each meeting is a [start, end] pair.
func canAttendMeetings(meetings [][]int) bool {
	sort.Slice(meetings, func(i, j int) bool {
		return meetings[i][0] < meetings[j][0]
	})
	for i := 1; i < len(meetings); i++ {
		if meetings[i][0] < meetings[i-1][1] {
			return false
		}
	}
	return true
}`
  },
  "meeting-rooms-ii": {
    "prompt": "Find the fewest rooms needed to host every meeting.",
    "sample": "meetings = [[2,6],[3,5],[5,8],[6,10]]",
    "cue": "Count active meetings and release a room before processing a start at the same time.",
    "walkthrough": "Two rooms are in use by time 3. The starts at 5 and 6 reuse rooms released at those times, so the peak is 2.",
    "idea": "Sort all starts and ends separately. Before counting each new start, release every meeting ending at or before it. The highest active count is the minimum number of rooms. Time O(n log n) and space O(n).",
    "go": `import "sort"

// Each meeting is a [start, end] pair with start < end.
func minMeetingRooms(meetings [][]int) int {
	starts, ends := make([]int, len(meetings)), make([]int, len(meetings))
	for i, meeting := range meetings {
		starts[i], ends[i] = meeting[0], meeting[1]
	}
	sort.Ints(starts)
	sort.Ints(ends)

	end, active, peak := 0, 0, 0
	for _, start := range starts {
		for end < len(ends) && ends[end] <= start {
			active--
			end++
		}
		active++
		peak = max(peak, active)
	}
	return peak
}`
  },
  "minimum-interval-to-include-each-query": {
    "prompt": "For each query, find the length of the smallest inclusive range that contains it.",
    "sample": "intervals = [[1,5],[3,4],[6,8]], queries = [2,3,7,10]",
    "cue": "Sort the queries, add intervals whose start has been reached, and remove heap-top intervals that end before the query.",
    "walkthrough": "Query 2 fits [1,5] of length 5. Query 3 fits the shorter [3,4], query 7 fits [6,8], and query 10 fits none, giving [5,2,3,−1].",
    "idea": "Process queries in increasing order. Add each interval whose left endpoint has been reached to a heap ordered by inclusive length. Discard expired intervals from the heap top. Copy the winning size back to the query’s original index. Time O(n log n + q log q) and space O(n + q).",
    "go": `import (
	"container/heap"
	"sort"
)

type intervalCandidate struct {
	length int
	end    int
}

type intervalHeap []intervalCandidate

func (h intervalHeap) Len() int           { return len(h) }
func (h intervalHeap) Less(i, j int) bool { return h[i].length < h[j].length }
func (h intervalHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *intervalHeap) Push(x any)        { *h = append(*h, x.(intervalCandidate)) }
func (h *intervalHeap) Pop() any {
	last := len(*h) - 1
	value := (*h)[last]
	*h = (*h)[:last]
	return value
}

func minInterval(intervals [][]int, queries []int) []int {
	sort.Slice(intervals, func(i, j int) bool {
		return intervals[i][0] < intervals[j][0]
	})
	order := make([]int, len(queries))
	for i := range order {
		order[i] = i
	}
	sort.Slice(order, func(i, j int) bool {
		return queries[order[i]] < queries[order[j]]
	})

	result := make([]int, len(queries))
	candidates := intervalHeap{}
	next := 0
	for _, index := range order {
		query := queries[index]
		for next < len(intervals) && intervals[next][0] <= query {
			start, end := intervals[next][0], intervals[next][1]
			heap.Push(&candidates, intervalCandidate{end - start + 1, end})
			next++
		}
		for len(candidates) > 0 && candidates[0].end < query {
			heap.Pop(&candidates)
		}
		result[index] = -1
		if len(candidates) > 0 {
			result[index] = candidates[0].length
		}
	}
	return result
}`
  },
  "spiral-matrix": {
    "prompt": "Read the matrix clockwise from the upper-left corner in spiral order.",
    "sample": "matrix = [[1,2],[3,4],[5,6]]",
    "cue": "Shrink the boundaries after each side and check whether any rows or columns remain.",
    "walkthrough": "Read 1, 2 across the top, then 4, 6 down the right. The bottom gives 5 and the remaining left cell gives 3, so return [1,2,4,6,5,3].",
    "idea": "Maintain four boundaries and consume each side clockwise. After consuming the top and right sides, check that a row or column remains before visiting the bottom or left. Time O(rows × cols) and auxiliary space O(1) aside from the output.",
    "go": `func spiralOrder(matrix [][]int) []int {
	top, bottom := 0, len(matrix)-1
	left, right := 0, len(matrix[0])-1
	result := make([]int, 0, len(matrix)*len(matrix[0]))
	for top <= bottom && left <= right {
		for col := left; col <= right; col++ {
			result = append(result, matrix[top][col])
		}
		top++
		for row := top; row <= bottom; row++ {
			result = append(result, matrix[row][right])
		}
		right--
		if top <= bottom {
			for col := right; col >= left; col-- {
				result = append(result, matrix[bottom][col])
			}
			bottom--
		}
		if left <= right {
			for row := bottom; row >= top; row-- {
				result = append(result, matrix[row][left])
			}
			left++
		}
	}
	return result
}`
  },
  "set-matrix-zeroes": {
    "prompt": "Set every row and column with an original zero to zero in place.",
    "sample": "matrix = [[1,2,0],[4,5,6],[7,8,9]]",
    "cue": "Record the zero rows and columns before overwriting anything, or new zeros will spread too far.",
    "walkthrough": "The only original zero marks the first row and third column. The result is [[0,0,0],[4,5,0],[7,8,0]].",
    "idea": "Use the first column and first row as markers, after preserving whether those borders themselves originally contain zero. Mark first, apply the markers to the interior, then zero the borders. Time O(rows × cols) and space O(1).",
    "go": `func setZeroes(matrix [][]int) {
	rows, cols := len(matrix), len(matrix[0])
	firstRow, firstCol := false, false
	for col := 0; col < cols; col++ {
		firstRow = firstRow || matrix[0][col] == 0
	}
	for row := 0; row < rows; row++ {
		firstCol = firstCol || matrix[row][0] == 0
	}

	for row := 1; row < rows; row++ {
		for col := 1; col < cols; col++ {
			if matrix[row][col] == 0 {
				matrix[row][0], matrix[0][col] = 0, 0
			}
		}
	}
	for row := 1; row < rows; row++ {
		for col := 1; col < cols; col++ {
			if matrix[row][0] == 0 || matrix[0][col] == 0 {
				matrix[row][col] = 0
			}
		}
	}
	if firstRow {
		for col := 0; col < cols; col++ {
			matrix[0][col] = 0
		}
	}
	if firstCol {
		for row := 0; row < rows; row++ {
			matrix[row][0] = 0
		}
	}
}`
  },
  "rotate-image": {
    "prompt": "Rotate the square matrix 90 degrees clockwise in place.",
    "sample": "matrix = [[2,4],[6,8]]",
    "cue": "Transposing and then reversing each row sends a cell to its clockwise position.",
    "walkthrough": "Transpose to [[2,6],[4,8]] and reverse both rows. The final matrix is [[6,2],[8,4]].",
    "idea": "Swap each pair of cells across the main diagonal once, then reverse each row. Together those operations send (row, col) to (col, n−1−row). Time O(n²) and space O(1).",
    "go": `func rotate(matrix [][]int) {
	n := len(matrix)
	for row := 0; row < n; row++ {
		for col := row + 1; col < n; col++ {
			matrix[row][col], matrix[col][row] = matrix[col][row], matrix[row][col]
		}
	}
	for _, row := range matrix {
		for left, right := 0, n-1; left < right; left, right = left+1, right-1 {
			row[left], row[right] = row[right], row[left]
		}
	}
}`
  },
  "happy-number": {
    "prompt": "Decide whether repeatedly summing squared digits reaches 1.",
    "sample": "n = 7",
    "cue": "A repeated intermediate number means the sequence has entered a cycle.",
    "walkthrough": "The digit-square sums give 7 → 49 → 97 → 130 → 10 → 1. The sequence reaches 1, so return true.",
    "idea": "Treat the digit-square sum as the next node. Move one pointer by one step and another by two until they meet. They meet at 1 exactly when the sequence reaches 1. For the judge’s bounded integer input the trajectory after the first transformation is bounded. Space O(1).",
    "go": `func isHappy(n int) bool {
	next := func(value int) int {
		sum := 0
		for value > 0 {
			digit := value % 10
			sum += digit * digit
			value /= 10
		}
		return sum
	}

	slow, fast := n, next(n)
	for slow != fast {
		slow = next(slow)
		fast = next(next(fast))
	}
	return slow == 1
}`
  },
  "plus-one": {
    "prompt": "Add one to a nonnegative integer stored as decimal digits.",
    "sample": "digits = [2,9,9]",
    "cue": "Process from the last digit until the carry disappears or passes the first digit.",
    "walkthrough": "Both trailing 9s turn into zeros and pass the carry left. The leading 2 becomes 3, giving [3,0,0].",
    "idea": "Work from the last digit. A 9 becomes 0 and passes the carry left. The first smaller digit can be incremented in place. If every digit was 9, allocate one extra cell. Time O(n) and auxiliary space O(1) aside from the output.",
    "go": `func plusOne(digits []int) []int {
	for i := len(digits) - 1; i >= 0; i-- {
		if digits[i] < 9 {
			digits[i]++
			return digits
		}
		digits[i] = 0
	}

	result := make([]int, len(digits)+1)
	result[0] = 1
	return result
}`
  },
  "powx-n": {
    "prompt": "Compute x raised to an integer power.",
    "sample": "x = 3, n = −3",
    "cue": "Invert the base for a negative exponent and use repeated squaring to halve the work.",
    "walkthrough": "Use base 1/3 with exponent 3. Multiply one copy of 1/3 by its square, giving 1/27.",
    "idea": "For a negative exponent, invert the base. Square the base at each halving of the exponent and multiply the result on odd steps. Halving the signed exponent toward zero avoids negating the minimum integer. Time O(log |n|) for nonzero n and space O(1).",
    "go": `func myPow(x float64, n int) float64 {
	if n < 0 {
		x = 1 / x
	}
	result := 1.0
	for n != 0 {
		if n%2 != 0 {
			result *= x
		}
		x *= x
		n /= 2
	}
	return result
}`
  },
  "multiply-strings": {
    "prompt": "Multiply two nonnegative decimal strings and return a string without converting either whole input to an integer.",
    "sample": "first = \"24\", second = \"13\"",
    "cue": "Each digit pair contributes to a place-value slot, and any excess must carry into the next slot.",
    "walkthrough": "The partial products are 24 × 3 = 72 and 24 × 10 = 240. Carry as needed when adding them to return \"312\".",
    "idea": "Each pair of decimal digits contributes to the slot at i+j+1. Put the remainder in that slot and carry to the previous slot. Strip leading zeros from the result. Time O(mn) and space O(m+n).",
    "go": `func multiply(num1 string, num2 string) string {
	if num1 == "0" || num2 == "0" {
		return "0"
	}

	digits := make([]int, len(num1)+len(num2))
	for i := len(num1) - 1; i >= 0; i-- {
		for j := len(num2) - 1; j >= 0; j-- {
			slot := i + j + 1
			product := int(num1[i]-'0')*int(num2[j]-'0') + digits[slot]
			digits[slot] = product % 10
			digits[slot-1] += product / 10
		}
	}

	result := make([]byte, 0, len(digits))
	for _, digit := range digits {
		if len(result) > 0 || digit != 0 {
			result = append(result, byte(digit)+'0')
		}
	}
	return string(result)
}`
  },
  "detect-squares": {
    "prompt": "Count axis-aligned squares that use the query point and three previously added points.",
    "sample": "add [1,1], [1,3], [3,1], then count [3,3]",
    "cue": "An opposite corner must have equal nonzero horizontal and vertical offsets, and multiplicities multiply.",
    "walkthrough": "Point [1,1] differs by 2 on both axes from the query. Both remaining corners exist once, so there is 1 square.",
    "idea": "Try each distinct stored point as the diagonal corner. Its horizontal and vertical offsets must have the same nonzero magnitude. Multiply the counts of that corner and the other two required points. Add is O(1) expected, Count is O(u), and space is O(u) for u unique points.",
    "go": `type DetectSquares struct {
	counts map[[2]int]int
}

func Constructor() DetectSquares {
	return DetectSquares{counts: make(map[[2]int]int)}
}

func (d *DetectSquares) Add(point []int) {
	d.counts[[2]int{point[0], point[1]}]++
}

func (d *DetectSquares) Count(point []int) int {
	x, y := point[0], point[1]
	answer := 0
	for diagonal, copies := range d.counts {
		dx, dy := diagonal[0]-x, diagonal[1]-y
		if dx == 0 || (dx != dy && dx != -dy) {
			continue
		}
		answer += copies * d.counts[[2]int{diagonal[0], y}] * d.counts[[2]int{x, diagonal[1]}]
	}
	return answer
}`
  },
  "single-number": {
    "prompt": "Find the only number that appears once when every other number appears twice.",
    "sample": "nums = [6,3,6,5,3]",
    "cue": "XOR cancels each equal pair and keeps the unpaired value.",
    "walkthrough": "The two 6s cancel and so do the two 3s. The remaining XOR value is 5.",
    "idea": "XOR is associative, and any value XOR itself is zero. Every duplicate pair cancels, leaving the unpaired value even when it is negative. Time O(n) and space O(1).",
    "go": `func singleNumber(nums []int) int {
	unique := 0
	for _, value := range nums {
		unique ^= value
	}
	return unique
}`
  },
  "number-of-1-bits": {
    "prompt": "Count the set bits in the number's binary representation.",
    "sample": "n = 22",
    "cue": "Clearing the lowest set bit repeatedly gives one count per iteration.",
    "walkthrough": "22 is binary 10110. Clearing set bits gives 10100, then 10000, then 0, so the count is 3.",
    "idea": "Subtracting one clears the lowest set bit and sets all lower bits. AND with the original value to clear just that set bit. The loop takes one step per set bit and O(1) space.",
    "go": `func hammingWeight(n int) int {
	count := 0
	for n != 0 {
		n &= n - 1
		count++
	}
	return count
}`
  },
  "counting-bits": {
    "prompt": "Report the set-bit count for every integer from 0 through n.",
    "sample": "n = 6",
    "cue": "The bits of i are those of i shifted right by one, plus i's least significant bit.",
    "walkthrough": "For example, 6 shifts to 3 and contributes no low bit. Applying that rule across 0 through 6 gives [0,1,1,2,1,2,2].",
    "idea": "The count for each integer is the previously found count for that integer shifted right by one, plus its low bit. Fill the output in increasing order. Time O(n) and auxiliary space O(1) aside from the output.",
    "go": `func countBits(n int) []int {
	counts := make([]int, n+1)
	for i := 1; i <= n; i++ {
		counts[i] = counts[i>>1] + (i & 1)
	}
	return counts
}`
  },
  "reverse-bits": {
    "prompt": "Reverse all 32 bits, including leading zeros.",
    "sample": "n = 10",
    "cue": "The bit at position i moves to position 31 − i.",
    "walkthrough": "10 has set bits at positions 1 and 3. They move to 30 and 28, so the result is 1,342,177,280.",
    "idea": "Shift each low bit of the input into the result in order. Repeat exactly 32 times so leading zeros become trailing zeros. Time O(32) and space O(1).",
    "go": `func reverseBits(n int) int {
	value := uint32(n)
	var reversed uint32
	for i := 0; i < 32; i++ {
		reversed = (reversed << 1) | (value & 1)
		value >>= 1
	}
	return int(reversed)
}`
  },
  "missing-number": {
    "prompt": "Find the missing value among the integers from zero through the array length.",
    "sample": "nums = [4,2,0,1]",
    "cue": "XOR all expected and observed values so each present number cancels.",
    "walkthrough": "Pair 0, 1, 2, and 4 with their copies from the full range. Only 3 is left, so return 3.",
    "idea": "XOR the indices 0 through n with all the observed values. Each present value appears twice in this combination, leaving the missing one. Time O(n) and space O(1).",
    "go": `func missingNumber(nums []int) int {
	missing := len(nums)
	for i, value := range nums {
		missing ^= i ^ value
	}
	return missing
}`
  },
  "sum-of-two-integers": {
    "prompt": "Add the integers without using the addition or subtraction operators.",
    "sample": "a = 6, b = 5",
    "cue": "XOR adds without carrying, and AND followed by a left shift finds the carry.",
    "walkthrough": "The first XOR gives binary 0011 and the carry is 1000. Combining them gives 1011 with no carry, so return 11.",
    "idea": "XOR adds columns with no carry. AND finds columns where both bits are set, and a left shift moves the carry to the next column. Use a fixed signed width so carries terminate even for negatives. Time O(32) and space O(1).",
    "go": `func getSum(a int, b int) int {
	partial, carry := int32(a), int32(b)
	for carry != 0 {
		partial, carry = partial^carry, (partial&carry)<<1
	}
	return int(partial)
}`
  },
  "reverse-integer": {
    "prompt": "Reverse a signed 32-bit integer, returning 0 on overflow without using 64-bit integers.",
    "sample": "x = −420",
    "cue": "Pull digits from the end one at a time and check the accumulator before appending a digit.",
    "walkthrough": "Read 0, 2, and 4 from the magnitude, so the new magnitude is 24. Restoring the sign gives −24.",
    "idea": "Take signed digits using remainder and divide toward zero. Before multiplying by ten, compare against the maximum and minimum divided by ten, including the final digit on a tie. Time O(number of digits) and space O(1).",
    "go": `func reverse(x int) int {
	const lower = -1 << 31
	const upper = 1<<31 - 1

	result := 0
	for x != 0 {
		digit := x % 10
		x /= 10
		if result > upper/10 || (result == upper/10 && digit > upper%10) {
			return 0
		}
		if result < lower/10 || (result == lower/10 && digit < lower%10) {
			return 0
		}
		result = result*10 + digit
	}
	return result
}`
  }
};
