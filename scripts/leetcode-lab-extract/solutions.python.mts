/**
 * Reference solutions for the LeetCode lab extraction — python3.
 *
 * Key: LeetCode titleSlug → Value: an annotation-free `class Solution` block
 * whose method name and argument ORDER exactly match the LeetCode python3
 * snippet for that problem. The driver (lib.mts) wraps these into a full
 * runnable program and every solution is verified against LeetCode's own
 * example outputs before anything is seeded.
 */
export const PYTHON_SOLUTIONS: Record<string, string> = {
  "two-sum": `
class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [seen[target - n], i]
            seen[n] = i
        return []
`,
  "merge-sorted-array": `
class Solution:
    def merge(self, nums1, m, nums2, n):
        i = m - 1
        j = n - 1
        k = m + n - 1
        while j >= 0:
            if i >= 0 and nums1[i] > nums2[j]:
                nums1[k] = nums1[i]
                i -= 1
            else:
                nums1[k] = nums2[j]
                j -= 1
            k -= 1
`,
  "longest-substring-without-repeating-characters": `
class Solution:
    def lengthOfLongestSubstring(self, s):
        seen = set()
        left = 0
        best = 0
        for right, ch in enumerate(s):
            while ch in seen:
                seen.remove(s[left])
                left += 1
            seen.add(ch)
            best = max(best, right - left + 1)
        return best
`,
  "add-two-numbers": `
class Solution:
    def addTwoNumbers(self, l1, l2):
        dummy = ListNode(0)
        cur = dummy
        carry = 0
        while l1 or l2 or carry:
            total = carry
            if l1:
                total += l1.val
                l1 = l1.next
            if l2:
                total += l2.val
                l2 = l2.next
            carry = total // 10
            cur.next = ListNode(total % 10)
            cur = cur.next
        return dummy.next
`,
  "longest-palindromic-substring": `
class Solution:
    def longestPalindrome(self, s):
        best = ""
        for i in range(len(s)):
            for l, r in ((i, i), (i, i + 1)):
                while l >= 0 and r < len(s) and s[l] == s[r]:
                    l -= 1
                    r += 1
                if r - l - 1 > len(best):
                    best = s[l + 1:r]
        return best
`,
  "trapping-rain-water": `
class Solution:
    def trap(self, height):
        left, right = 0, len(height) - 1
        left_max = right_max = 0
        total = 0
        while left < right:
            if height[left] < height[right]:
                if height[left] >= left_max:
                    left_max = height[left]
                else:
                    total += left_max - height[left]
                left += 1
            else:
                if height[right] >= right_max:
                    right_max = height[right]
                else:
                    total += right_max - height[right]
                right -= 1
        return total
`,
  "merge-intervals": `
class Solution:
    def merge(self, intervals):
        intervals.sort(key=lambda x: x[0])
        merged = []
        for start, end in intervals:
            if merged and start <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], end)
            else:
                merged.append([start, end])
        return merged
`,
  "valid-parentheses": `
class Solution:
    def isValid(self, s):
        pairs = {')': '(', ']': '[', '}': '{'}
        stack = []
        for ch in s:
            if ch in '([{':
                stack.append(ch)
            elif not stack or stack[-1] != pairs[ch]:
                return False
            else:
                stack.pop()
        return not stack
`,
  "median-of-two-sorted-arrays": `
class Solution:
    def findMedianSortedArrays(self, nums1, nums2):
        if len(nums1) > len(nums2):
            nums1, nums2 = nums2, nums1
        m, n = len(nums1), len(nums2)
        total = m + n
        half = (total + 1) // 2
        lo, hi = 0, m
        while lo <= hi:
            i = (lo + hi) // 2
            j = half - i
            left1 = nums1[i - 1] if i > 0 else float('-inf')
            right1 = nums1[i] if i < m else float('inf')
            left2 = nums2[j - 1] if j > 0 else float('-inf')
            right2 = nums2[j] if j < n else float('inf')
            if left1 <= right2 and left2 <= right1:
                if total % 2 == 1:
                    return float(max(left1, left2))
                return (max(left1, left2) + min(right1, right2)) / 2.0
            elif left1 > right2:
                hi = i - 1
            else:
                lo = i + 1
        return 0.0
`,
  "maximum-subarray": `
class Solution:
    def maxSubArray(self, nums):
        best = cur = nums[0]
        for n in nums[1:]:
            cur = max(n, cur + n)
            best = max(best, cur)
        return best
`,
  "3sum": `
class Solution:
    def threeSum(self, nums):
        nums.sort()
        res = []
        n = len(nums)
        for i in range(n - 2):
            if i > 0 and nums[i] == nums[i - 1]:
                continue
            if nums[i] > 0:
                break
            l, r = i + 1, n - 1
            while l < r:
                s = nums[i] + nums[l] + nums[r]
                if s < 0:
                    l += 1
                elif s > 0:
                    r -= 1
                else:
                    res.append([nums[i], nums[l], nums[r]])
                    l += 1
                    r -= 1
                    while l < r and nums[l] == nums[l - 1]:
                        l += 1
                    while l < r and nums[r] == nums[r + 1]:
                        r -= 1
        return res
`,
  "group-anagrams": `
class Solution:
    def groupAnagrams(self, strs):
        buckets = {}
        for s in strs:
            key = ''.join(sorted(s))
            buckets.setdefault(key, []).append(s)
        return list(buckets.values())
`,
  "search-in-rotated-sorted-array": `
class Solution:
    def search(self, nums, target):
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[lo] <= nums[mid]:
                if nums[lo] <= target < nums[mid]:
                    hi = mid - 1
                else:
                    lo = mid + 1
            else:
                if nums[mid] < target <= nums[hi]:
                    lo = mid + 1
                else:
                    hi = mid - 1
        return -1
`,
  "reverse-nodes-in-k-group": `
class Solution:
    def reverseKGroup(self, head, k):
        node = head
        for _ in range(k):
            if not node:
                return head
            node = node.next
        prev = None
        cur = head
        for _ in range(k):
            nxt = cur.next
            cur.next = prev
            prev = cur
            cur = nxt
        head.next = self.reverseKGroup(cur, k)
        return prev
`,
  "merge-two-sorted-lists": `
class Solution:
    def mergeTwoLists(self, list1, list2):
        dummy = ListNode(0)
        cur = dummy
        while list1 and list2:
            if list1.val <= list2.val:
                cur.next = list1
                list1 = list1.next
            else:
                cur.next = list2
                list2 = list2.next
            cur = cur.next
        cur.next = list1 if list1 else list2
        return dummy.next
`,
  "spiral-matrix": `
class Solution:
    def spiralOrder(self, matrix):
        res = []
        top, bottom = 0, len(matrix) - 1
        left, right = 0, len(matrix[0]) - 1
        while top <= bottom and left <= right:
            for c in range(left, right + 1):
                res.append(matrix[top][c])
            top += 1
            for r in range(top, bottom + 1):
                res.append(matrix[r][right])
            right -= 1
            if top <= bottom:
                for c in range(right, left - 1, -1):
                    res.append(matrix[bottom][c])
                bottom -= 1
            if left <= right:
                for r in range(bottom, top - 1, -1):
                    res.append(matrix[r][left])
                left += 1
        return res
`,
  "roman-to-integer": `
class Solution:
    def romanToInt(self, s):
        values = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}
        total = 0
        for i, ch in enumerate(s):
            v = values[ch]
            if i + 1 < len(s) and values[s[i + 1]] > v:
                total -= v
            else:
                total += v
        return total
`,
  "climbing-stairs": `
class Solution:
    def climbStairs(self, n):
        a, b = 1, 1
        for _ in range(n - 1):
            a, b = b, a + b
        return b
`,
  "rotate-image": `
class Solution:
    def rotate(self, matrix):
        n = len(matrix)
        for i in range(n):
            for j in range(i + 1, n):
                matrix[i][j], matrix[j][i] = matrix[j][i], matrix[i][j]
        for row in matrix:
            row.reverse()
`,
  "container-with-most-water": `
class Solution:
    def maxArea(self, height):
        l, r = 0, len(height) - 1
        best = 0
        while l < r:
            best = max(best, min(height[l], height[r]) * (r - l))
            if height[l] < height[r]:
                l += 1
            else:
                r -= 1
        return best
`,
  "merge-k-sorted-lists": `
import heapq


class Solution:
    def mergeKLists(self, lists):
        heap = []
        counter = 0
        for node in lists:
            if node:
                heapq.heappush(heap, (node.val, counter, node))
                counter += 1
        dummy = ListNode(0)
        cur = dummy
        while heap:
            val, _, node = heapq.heappop(heap)
            cur.next = node
            cur = cur.next
            if node.next:
                heapq.heappush(heap, (node.next.val, counter, node.next))
                counter += 1
        return dummy.next
`,
  "palindrome-number": `
class Solution:
    def isPalindrome(self, x):
        if x < 0 or (x % 10 == 0 and x != 0):
            return False
        rev = 0
        while x > rev:
            rev = rev * 10 + x % 10
            x //= 10
        return x == rev or x == rev // 10
`,
  "sort-colors": `
class Solution:
    def sortColors(self, nums):
        low = 0
        mid = 0
        high = len(nums) - 1
        while mid <= high:
            if nums[mid] == 0:
                nums[low], nums[mid] = nums[mid], nums[low]
                low += 1
                mid += 1
            elif nums[mid] == 1:
                mid += 1
            else:
                nums[mid], nums[high] = nums[high], nums[mid]
                high -= 1
`,
  "longest-common-prefix": `
class Solution:
    def longestCommonPrefix(self, strs):
        if not strs:
            return ""
        prefix = strs[0]
        for s in strs[1:]:
            while not s.startswith(prefix):
                prefix = prefix[:-1]
                if not prefix:
                    return ""
        return prefix
`,
  "remove-duplicates-from-sorted-array": `
class Solution:
    def removeDuplicates(self, nums):
        if not nums:
            return 0
        k = 1
        for i in range(1, len(nums)):
            if nums[i] != nums[k - 1]:
                nums[k] = nums[i]
                k += 1
        return k
`,
  "set-matrix-zeroes": `
class Solution:
    def setZeroes(self, matrix):
        m, n = len(matrix), len(matrix[0])
        first_row = any(matrix[0][j] == 0 for j in range(n))
        first_col = any(matrix[i][0] == 0 for i in range(m))
        for i in range(1, m):
            for j in range(1, n):
                if matrix[i][j] == 0:
                    matrix[i][0] = 0
                    matrix[0][j] = 0
        for i in range(1, m):
            for j in range(1, n):
                if matrix[i][0] == 0 or matrix[0][j] == 0:
                    matrix[i][j] = 0
        if first_row:
            for j in range(n):
                matrix[0][j] = 0
        if first_col:
            for i in range(m):
                matrix[i][0] = 0
`,
  "letter-combinations-of-a-phone-number": `
class Solution:
    def letterCombinations(self, digits):
        if not digits:
            return []
        phone = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl',
                 '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}
        res = ['']
        for d in digits:
            res = [prefix + ch for prefix in res for ch in phone[d]]
        return res
`,
  "reverse-integer": `
class Solution:
    def reverse(self, x):
        sign = -1 if x < 0 else 1
        x = abs(x)
        rev = 0
        while x:
            rev = rev * 10 + x % 10
            x //= 10
        rev *= sign
        if rev < -2**31 or rev > 2**31 - 1:
            return 0
        return rev
`,
  "word-search": `
class Solution:
    def exist(self, board, word):
        rows, cols = len(board), len(board[0])

        def dfs(r, c, idx):
            if idx == len(word):
                return True
            if r < 0 or r >= rows or c < 0 or c >= cols:
                return False
            if board[r][c] != word[idx]:
                return False
            saved = board[r][c]
            board[r][c] = '#'
            found = (dfs(r + 1, c, idx + 1) or dfs(r - 1, c, idx + 1)
                     or dfs(r, c + 1, idx + 1) or dfs(r, c - 1, idx + 1))
            board[r][c] = saved
            return found

        for r in range(rows):
            for c in range(cols):
                if dfs(r, c, 0):
                    return True
        return False
`,
  "generate-parentheses": `
class Solution:
    def generateParenthesis(self, n):
        res = []

        def backtrack(current, open_count, close_count):
            if len(current) == 2 * n:
                res.append(current)
                return
            if open_count < n:
                backtrack(current + '(', open_count + 1, close_count)
            if close_count < open_count:
                backtrack(current + ')', open_count, close_count + 1)

        backtrack('', 0, 0)
        return res
`,
  "jump-game": `
class Solution:
    def canJump(self, nums):
        reach = 0
        for i, n in enumerate(nums):
            if i > reach:
                return False
            reach = max(reach, i + n)
        return True
`,
  "next-permutation": `
class Solution:
    def nextPermutation(self, nums):
        n = len(nums)
        i = n - 2
        while i >= 0 and nums[i] >= nums[i + 1]:
            i -= 1
        if i >= 0:
            j = n - 1
            while nums[j] <= nums[i]:
                j -= 1
            nums[i], nums[j] = nums[j], nums[i]
        left, right = i + 1, n - 1
        while left < right:
            nums[left], nums[right] = nums[right], nums[left]
            left += 1
            right -= 1
`,
  "remove-element": `
class Solution:
    def removeElement(self, nums, val):
        k = 0
        for i in range(len(nums)):
            if nums[i] != val:
                nums[k] = nums[i]
                k += 1
        return k
`,
  "minimum-path-sum": `
class Solution:
    def minPathSum(self, grid):
        m, n = len(grid), len(grid[0])
        for i in range(m):
            for j in range(n):
                if i == 0 and j == 0:
                    continue
                elif i == 0:
                    grid[i][j] += grid[i][j - 1]
                elif j == 0:
                    grid[i][j] += grid[i - 1][j]
                else:
                    grid[i][j] += min(grid[i - 1][j], grid[i][j - 1])
        return grid[m - 1][n - 1]
`,
  "binary-tree-zigzag-level-order-traversal": `
class Solution:
    def zigzagLevelOrder(self, root):
        if not root:
            return []
        res = []
        level = [root]
        left_to_right = True
        while level:
            values = [node.val for node in level]
            res.append(values if left_to_right else values[::-1])
            next_level = []
            for node in level:
                if node.left:
                    next_level.append(node.left)
                if node.right:
                    next_level.append(node.right)
            level = next_level
            left_to_right = not left_to_right
        return res
`,
  "string-to-integer-atoi": `
class Solution:
    def myAtoi(self, s):
        i = 0
        n = len(s)
        while i < n and s[i] == ' ':
            i += 1
        sign = 1
        if i < n and (s[i] == '+' or s[i] == '-'):
            if s[i] == '-':
                sign = -1
            i += 1
        result = 0
        while i < n and s[i].isdigit():
            result = result * 10 + (ord(s[i]) - ord('0'))
            i += 1
        result *= sign
        limit = 2**31
        if result < -limit:
            return -limit
        if result > limit - 1:
            return limit - 1
        return result
`,
  "validate-binary-search-tree": `
class Solution:
    def isValidBST(self, root):
        def valid(node, low, high):
            if not node:
                return True
            if not (low < node.val < high):
                return False
            return valid(node.left, low, node.val) and valid(node.right, node.val, high)
        return valid(root, float('-inf'), float('inf'))
`,
  "first-missing-positive": `
class Solution:
    def firstMissingPositive(self, nums):
        n = len(nums)
        for i in range(n):
            while 1 <= nums[i] <= n and nums[nums[i] - 1] != nums[i]:
                j = nums[i] - 1
                nums[i], nums[j] = nums[j], nums[i]
        for i in range(n):
            if nums[i] != i + 1:
                return i + 1
        return n + 1
`,
  "find-the-index-of-the-first-occurrence-in-a-string": `
class Solution:
    def strStr(self, haystack, needle):
        return haystack.find(needle)
`,
  "combination-sum": `
class Solution:
    def combinationSum(self, candidates, target):
        res = []
        candidates.sort()

        def backtrack(start, remaining, path):
            if remaining == 0:
                res.append(path[:])
                return
            for i in range(start, len(candidates)):
                if candidates[i] > remaining:
                    break
                path.append(candidates[i])
                backtrack(i, remaining - candidates[i], path)
                path.pop()

        backtrack(0, target, [])
        return res
`,
  "find-first-and-last-position-of-element-in-sorted-array": `
class Solution:
    def searchRange(self, nums, target):
        def find_first():
            lo, hi = 0, len(nums) - 1
            first = -1
            while lo <= hi:
                mid = (lo + hi) // 2
                if nums[mid] == target:
                    first = mid
                    hi = mid - 1
                elif nums[mid] < target:
                    lo = mid + 1
                else:
                    hi = mid - 1
            return first

        def find_last():
            lo, hi = 0, len(nums) - 1
            last = -1
            while lo <= hi:
                mid = (lo + hi) // 2
                if nums[mid] == target:
                    last = mid
                    lo = mid + 1
                elif nums[mid] < target:
                    lo = mid + 1
                else:
                    hi = mid - 1
            return last

        return [find_first(), find_last()]
`,
  "largest-rectangle-in-histogram": `
class Solution:
    def largestRectangleArea(self, heights):
        stack = []
        best = 0
        extended = heights + [0]
        for i, h in enumerate(extended):
            while stack and extended[stack[-1]] >= h:
                height = extended[stack.pop()]
                width = i if not stack else i - stack[-1] - 1
                best = max(best, height * width)
            stack.append(i)
        return best
`,
  "jump-game-ii": `
class Solution:
    def jump(self, nums):
        jumps = 0
        current_end = 0
        farthest = 0
        for i in range(len(nums) - 1):
            farthest = max(farthest, i + nums[i])
            if i == current_end:
                jumps += 1
                current_end = farthest
        return jumps
`,
  "permutations": `
class Solution:
    def permute(self, nums):
        res = []
        used = [False] * len(nums)

        def backtrack(path):
            if len(path) == len(nums):
                res.append(path[:])
                return
            for i in range(len(nums)):
                if not used[i]:
                    used[i] = True
                    path.append(nums[i])
                    backtrack(path)
                    path.pop()
                    used[i] = False

        backtrack([])
        return res
`,
  "unique-paths": `
class Solution:
    def uniquePaths(self, m, n):
        row = [1] * n
        for _ in range(1, m):
            for j in range(1, n):
                row[j] += row[j - 1]
        return row[n - 1]
`,
  "swap-nodes-in-pairs": `
class Solution:
    def swapPairs(self, head):
        dummy = ListNode(0, head)
        prev = dummy
        while prev.next and prev.next.next:
            first = prev.next
            second = first.next
            first.next = second.next
            second.next = first
            prev.next = second
            prev = first
        return dummy.next
`,
  "4sum": `
class Solution:
    def fourSum(self, nums, target):
        nums.sort()
        n = len(nums)
        res = []
        for i in range(n - 3):
            if i > 0 and nums[i] == nums[i - 1]:
                continue
            for j in range(i + 1, n - 2):
                if j > i + 1 and nums[j] == nums[j - 1]:
                    continue
                l, r = j + 1, n - 1
                while l < r:
                    total = nums[i] + nums[j] + nums[l] + nums[r]
                    if total < target:
                        l += 1
                    elif total > target:
                        r -= 1
                    else:
                        res.append([nums[i], nums[j], nums[l], nums[r]])
                        l += 1
                        r -= 1
                        while l < r and nums[l] == nums[l - 1]:
                            l += 1
                        while l < r and nums[r] == nums[r + 1]:
                            r -= 1
        return res
`,
  "search-insert-position": `
class Solution:
    def searchInsert(self, nums, target):
        lo, hi = 0, len(nums)
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] < target:
                lo = mid + 1
            else:
                hi = mid
        return lo
`,
  "powx-n": `
class Solution:
    def myPow(self, x, n):
        if n < 0:
            x = 1.0 / x
            n = -n
        result = 1.0
        while n:
            if n & 1:
                result *= x
            x *= x
            n >>= 1
        return result
`,
  "integer-to-roman": `
class Solution:
    def intToRoman(self, num):
        values = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'),
                  (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'),
                  (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]
        res = []
        for value, symbol in values:
            while num >= value:
                res.append(symbol)
                num -= value
        return ''.join(res)
`,
  subsets: `
class Solution:
    def subsets(self, nums):
        res = []

        def backtrack(start, path):
            res.append(path[:])
            for i in range(start, len(nums)):
                path.append(nums[i])
                backtrack(i + 1, path)
                path.pop()

        backtrack(0, [])
        return res
`,
  "regular-expression-matching": `
class Solution:
    def isMatch(self, s, p):
        m, n = len(s), len(p)
        dp = [[False] * (n + 1) for _ in range(m + 1)]
        dp[0][0] = True
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                dp[0][j] = dp[0][j - 2]
        for i in range(1, m + 1):
            for j in range(1, n + 1):
                if p[j - 1] == '*':
                    dp[i][j] = dp[i][j - 2] or (dp[i - 1][j] and (p[j - 2] == s[i - 1] or p[j - 2] == '.'))
                else:
                    dp[i][j] = dp[i - 1][j - 1] and (p[j - 1] == s[i - 1] or p[j - 1] == '.')
        return dp[m][n]
`,
  "search-a-2d-matrix": `
class Solution:
    def searchMatrix(self, matrix, target):
        rows, cols = len(matrix), len(matrix[0])
        lo, hi = 0, rows * cols - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            value = matrix[mid // cols][mid % cols]
            if value == target:
                return True
            elif value < target:
                lo = mid + 1
            else:
                hi = mid - 1
        return False
`,
  "binary-tree-level-order-traversal": `
class Solution:
    def levelOrder(self, root):
        if not root:
            return []
        res = []
        level = [root]
        while level:
            res.append([node.val for node in level])
            next_level = []
            for node in level:
                if node.left:
                    next_level.append(node.left)
                if node.right:
                    next_level.append(node.right)
            level = next_level
        return res
`,
  "n-queens": `
class Solution:
    def solveNQueens(self, n):
        res = []
        cols = set()
        diag1 = set()
        diag2 = set()
        board = []

        def backtrack(row):
            if row == n:
                res.append(board[:])
                return
            for col in range(n):
                if col in cols or (row - col) in diag1 or (row + col) in diag2:
                    continue
                cols.add(col)
                diag1.add(row - col)
                diag2.add(row + col)
                board.append('.' * col + 'Q' + '.' * (n - col - 1))
                backtrack(row + 1)
                cols.remove(col)
                diag1.remove(row - col)
                diag2.remove(row + col)
                board.pop()

        backtrack(0)
        return res
`,
  "valid-sudoku": `
class Solution:
    def isValidSudoku(self, board):
        rows = [set() for _ in range(9)]
        cols = [set() for _ in range(9)]
        boxes = [set() for _ in range(9)]
        for i in range(9):
            for j in range(9):
                v = board[i][j]
                if v == '.':
                    continue
                b = (i // 3) * 3 + (j // 3)
                if v in rows[i] or v in cols[j] or v in boxes[b]:
                    return False
                rows[i].add(v)
                cols[j].add(v)
                boxes[b].add(v)
        return True
`,
  "binary-tree-inorder-traversal": `
class Solution:
    def inorderTraversal(self, root):
        res = []
        stack = []
        node = root
        while node or stack:
            while node:
                stack.append(node)
                node = node.left
            node = stack.pop()
            res.append(node.val)
            node = node.right
        return res
`,
  "divide-two-integers": `
class Solution:
    def divide(self, dividend, divisor):
        limit = 2**31 - 1
        if dividend == -2**31 and divisor == -1:
            return limit
        negative = (dividend < 0) != (divisor < 0)
        a = abs(dividend)
        b = abs(divisor)
        result = 0
        while a >= b:
            shifted = b
            multiple = 1
            while a >= (shifted << 1):
                shifted <<= 1
                multiple <<= 1
            a -= shifted
            result += multiple
        if negative:
            result = -result
        return result
`,
  "remove-nth-node-from-end-of-list": `
class Solution:
    def removeNthFromEnd(self, head, n):
        dummy = ListNode(0, head)
        fast = slow = dummy
        for _ in range(n):
            fast = fast.next
        while fast.next:
            fast = fast.next
            slow = slow.next
        slow.next = slow.next.next
        return dummy.next
`,
  "edit-distance": `
class Solution:
    def minDistance(self, word1, word2):
        m, n = len(word1), len(word2)
        dp = [[0] * (n + 1) for _ in range(m + 1)]
        for i in range(m + 1):
            dp[i][0] = i
        for j in range(n + 1):
            dp[0][j] = j
        for i in range(1, m + 1):
            for j in range(1, n + 1):
                if word1[i - 1] == word2[j - 1]:
                    dp[i][j] = dp[i - 1][j - 1]
                else:
                    dp[i][j] = 1 + min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1])
        return dp[m][n]
`,
  "simplify-path": `
class Solution:
    def simplifyPath(self, path):
        parts = []
        for part in path.split('/'):
            if part == '' or part == '.':
                continue
            if part == '..':
                if parts:
                    parts.pop()
            else:
                parts.append(part)
        return '/' + '/'.join(parts)
`,
  "restore-ip-addresses": `
class Solution:
    def restoreIpAddresses(self, s):
        res = []

        def valid_part(part):
            if not part:
                return False
            if len(part) > 1 and part[0] == '0':
                return False
            return 0 <= int(part) <= 255

        def backtrack(start, parts):
            if len(parts) == 4:
                if start == len(s):
                    res.append('.'.join(parts))
                return
            for length in range(1, 4):
                if start + length > len(s):
                    break
                part = s[start:start + length]
                if valid_part(part):
                    backtrack(start + length, parts + [part])

        backtrack(0, [])
        return res
`,
  "sudoku-solver": `
class Solution:
    def solveSudoku(self, board):
        rows = [set() for _ in range(9)]
        cols = [set() for _ in range(9)]
        boxes = [set() for _ in range(9)]
        empties = []
        for i in range(9):
            for j in range(9):
                v = board[i][j]
                if v == '.':
                    empties.append((i, j))
                else:
                    rows[i].add(v)
                    cols[j].add(v)
                    boxes[(i // 3) * 3 + (j // 3)].add(v)

        def backtrack(idx):
            if idx == len(empties):
                return True
            i, j = empties[idx]
            b = (i // 3) * 3 + (j // 3)
            for ch in '123456789':
                if ch in rows[i] or ch in cols[j] or ch in boxes[b]:
                    continue
                board[i][j] = ch
                rows[i].add(ch)
                cols[j].add(ch)
                boxes[b].add(ch)
                if backtrack(idx + 1):
                    return True
                board[i][j] = '.'
                rows[i].remove(ch)
                cols[j].remove(ch)
                boxes[b].remove(ch)
            return False

        backtrack(0)
`,
  "longest-valid-parentheses": `
class Solution:
    def longestValidParentheses(self, s):
        stack = [-1]
        best = 0
        for i, ch in enumerate(s):
            if ch == '(':
                stack.append(i)
            else:
                stack.pop()
                if not stack:
                    stack.append(i)
                else:
                    best = max(best, i - stack[-1])
        return best
`,
  "decode-ways": `
class Solution:
    def numDecodings(self, s):
        if not s or s[0] == '0':
            return 0
        prev2, prev1 = 1, 1
        for i in range(1, len(s)):
            current = 0
            if s[i] != '0':
                current += prev1
            two = int(s[i - 1:i + 1])
            if 10 <= two <= 26:
                current += prev2
            prev2, prev1 = prev1, current
        return prev1
`,
  "maximal-rectangle": `
class Solution:
    def maximalRectangle(self, matrix):
        if not matrix or not matrix[0]:
            return 0
        n = len(matrix[0])
        heights = [0] * n
        best = 0
        for row in matrix:
            for j in range(n):
                heights[j] = heights[j] + 1 if row[j] == '1' else 0
            stack = []
            extended = heights + [0]
            for i, h in enumerate(extended):
                while stack and extended[stack[-1]] >= h:
                    height = extended[stack.pop()]
                    width = i if not stack else i - stack[-1] - 1
                    best = max(best, height * width)
                stack.append(i)
        return best
`,
  "sqrtx": `
class Solution:
    def mySqrt(self, x):
        if x < 2:
            return x
        lo, hi = 1, x // 2
        while lo <= hi:
            mid = (lo + hi) // 2
            if mid * mid == x:
                return mid
            elif mid * mid < x:
                lo = mid + 1
            else:
                hi = mid - 1
        return hi
`,
  "reverse-linked-list-ii": `
class Solution:
    def reverseBetween(self, head, left, right):
        dummy = ListNode(0, head)
        prev = dummy
        for _ in range(left - 1):
            prev = prev.next
        start = prev.next
        then = start.next
        for _ in range(right - left):
            start.next = then.next
            then.next = prev.next
            prev.next = then
            then = start.next
        return dummy.next
`,
  "permutations-ii": `
class Solution:
    def permuteUnique(self, nums):
        nums.sort()
        res = []
        used = [False] * len(nums)

        def backtrack(path):
            if len(path) == len(nums):
                res.append(path[:])
                return
            for i in range(len(nums)):
                if used[i]:
                    continue
                if i > 0 and nums[i] == nums[i - 1] and not used[i - 1]:
                    continue
                used[i] = True
                path.append(nums[i])
                backtrack(path)
                path.pop()
                used[i] = False

        backtrack([])
        return res
`,
  "zigzag-conversion": `
class Solution:
    def convert(self, s, numRows):
        if numRows == 1 or numRows >= len(s):
            return s
        rows = [''] * numRows
        current = 0
        step = 1
        for ch in s:
            rows[current] += ch
            if current == 0:
                step = 1
            elif current == numRows - 1:
                step = -1
            current += step
        return ''.join(rows)
`,
  "plus-one": `
class Solution:
    def plusOne(self, digits):
        for i in range(len(digits) - 1, -1, -1):
            if digits[i] < 9:
                digits[i] += 1
                return digits
            digits[i] = 0
        return [1] + digits
`,
  "symmetric-tree": `
class Solution:
    def isSymmetric(self, root):
        def mirror(a, b):
            if not a and not b:
                return True
            if not a or not b:
                return False
            return a.val == b.val and mirror(a.left, b.right) and mirror(a.right, b.left)
        return mirror(root, root)
`,
  "add-binary": `
class Solution:
    def addBinary(self, a, b):
        i, j = len(a) - 1, len(b) - 1
        carry = 0
        res = []
        while i >= 0 or j >= 0 or carry:
            total = carry
            if i >= 0:
                total += ord(a[i]) - ord('0')
                i -= 1
            if j >= 0:
                total += ord(b[j]) - ord('0')
                j -= 1
            res.append(str(total % 2))
            carry = total // 2
        return ''.join(reversed(res))
`,
  "minimum-window-substring": `
class Solution:
    def minWindow(self, s, t):
        if not t or not s or len(t) > len(s):
            return ""
        need = {}
        for ch in t:
            need[ch] = need.get(ch, 0) + 1
        missing = len(t)
        left = 0
        best_start = 0
        best_len = float('inf')
        for right, ch in enumerate(s):
            if need.get(ch, 0) > 0:
                missing -= 1
            need[ch] = need.get(ch, 0) - 1
            while missing == 0:
                if right - left + 1 < best_len:
                    best_start = left
                    best_len = right - left + 1
                need[s[left]] += 1
                if need[s[left]] > 0:
                    missing += 1
                left += 1
        return "" if best_len == float('inf') else s[best_start:best_start + best_len]
`,
  "search-in-rotated-sorted-array-ii": `
class Solution:
    def search(self, nums, target):
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return True
            if nums[lo] == nums[mid] == nums[hi]:
                lo += 1
                hi -= 1
            elif nums[lo] <= nums[mid]:
                if nums[lo] <= target < nums[mid]:
                    hi = mid - 1
                else:
                    lo = mid + 1
            else:
                if nums[mid] < target <= nums[hi]:
                    lo = mid + 1
                else:
                    hi = mid - 1
        return False
`,
  "wildcard-matching": `
class Solution:
    def isMatch(self, s, p):
        si = pi = 0
        star = -1
        match = 0
        while si < len(s):
            if pi < len(p) and (p[pi] == s[si] or p[pi] == '?'):
                si += 1
                pi += 1
            elif pi < len(p) and p[pi] == '*':
                star = pi
                match = si
                pi += 1
            elif star != -1:
                pi = star + 1
                match += 1
                si = match
            else:
                return False
        while pi < len(p) and p[pi] == '*':
            pi += 1
        return pi == len(p)
`,
  "remove-duplicates-from-sorted-list": `
class Solution:
    def deleteDuplicates(self, head):
        cur = head
        while cur and cur.next:
            if cur.val == cur.next.val:
                cur.next = cur.next.next
            else:
                cur = cur.next
        return head
`,
  "remove-duplicates-from-sorted-array-ii": `
class Solution:
    def removeDuplicates(self, nums):
        k = 0
        for n in nums:
            if k < 2 or n != nums[k - 2]:
                nums[k] = n
                k += 1
        return k
`,
  "insert-interval": `
class Solution:
    def insert(self, intervals, newInterval):
        res = []
        i = 0
        n = len(intervals)
        while i < n and intervals[i][1] < newInterval[0]:
            res.append(intervals[i])
            i += 1
        while i < n and intervals[i][0] <= newInterval[1]:
            newInterval[0] = min(newInterval[0], intervals[i][0])
            newInterval[1] = max(newInterval[1], intervals[i][1])
            i += 1
        res.append(newInterval)
        while i < n:
            res.append(intervals[i])
            i += 1
        return res
`,
  "combination-sum-ii": `
class Solution:
    def combinationSum2(self, candidates, target):
        candidates.sort()
        res = []

        def backtrack(start, remaining, path):
            if remaining == 0:
                res.append(path[:])
                return
            for i in range(start, len(candidates)):
                if i > start and candidates[i] == candidates[i - 1]:
                    continue
                if candidates[i] > remaining:
                    break
                path.append(candidates[i])
                backtrack(i + 1, remaining - candidates[i], path)
                path.pop()

        backtrack(0, target, [])
        return res
`,
  "multiply-strings": `
class Solution:
    def multiply(self, num1, num2):
        if num1 == "0" or num2 == "0":
            return "0"
        m, n = len(num1), len(num2)
        result = [0] * (m + n)
        for i in range(m - 1, -1, -1):
            for j in range(n - 1, -1, -1):
                mul = (ord(num1[i]) - ord('0')) * (ord(num2[j]) - ord('0'))
                pos2 = i + j + 1
                total = mul + result[pos2]
                result[pos2] = total % 10
                result[i + j] += total // 10
        start = 0
        while start < len(result) - 1 and result[start] == 0:
            start += 1
        return ''.join(str(d) for d in result[start:])
`,
  "text-justification": `
class Solution:
    def fullJustify(self, words, maxWidth):
        res = []
        line = []
        line_length = 0
        for word in words:
            if line_length + len(line) + len(word) > maxWidth:
                spaces = maxWidth - line_length
                gaps = len(line) - 1
                if gaps == 0:
                    res.append(line[0] + ' ' * spaces)
                else:
                    base = spaces // gaps
                    extra = spaces % gaps
                    parts = []
                    for i, w in enumerate(line):
                        parts.append(w)
                        if i < gaps:
                            parts.append(' ' * (base + (1 if i < extra else 0)))
                    res.append(''.join(parts))
                line = []
                line_length = 0
            line.append(word)
            line_length += len(word)
        last_line = ' '.join(line)
        res.append(last_line + ' ' * (maxWidth - len(last_line)))
        return res
`,
  "spiral-matrix-ii": `
class Solution:
    def generateMatrix(self, n):
        matrix = [[0] * n for _ in range(n)]
        top, bottom = 0, n - 1
        left, right = 0, n - 1
        value = 1
        while top <= bottom and left <= right:
            for c in range(left, right + 1):
                matrix[top][c] = value
                value += 1
            top += 1
            for r in range(top, bottom + 1):
                matrix[r][right] = value
                value += 1
            right -= 1
            if top <= bottom:
                for c in range(right, left - 1, -1):
                    matrix[bottom][c] = value
                    value += 1
                bottom -= 1
            if left <= right:
                for r in range(bottom, top - 1, -1):
                    matrix[r][left] = value
                    value += 1
                left += 1
        return matrix
`,
  "length-of-last-word": `
class Solution:
    def lengthOfLastWord(self, s):
        return len(s.rstrip().split(' ')[-1])
`,
  "recover-binary-search-tree": `
class Solution:
    def recoverTree(self, root):
        first = second = prev = None
        stack = []
        node = root
        while stack or node:
            while node:
                stack.append(node)
                node = node.left
            node = stack.pop()
            if prev and prev.val > node.val:
                if not first:
                    first = prev
                second = node
            prev = node
            node = node.right
        if first and second:
            first.val, second.val = second.val, first.val
`,
  "interleaving-string": `
class Solution:
    def isInterleave(self, s1, s2, s3):
        m, n = len(s1), len(s2)
        if m + n != len(s3):
            return False
        dp = [[False] * (n + 1) for _ in range(m + 1)]
        dp[0][0] = True
        for i in range(m + 1):
            for j in range(n + 1):
                if i > 0 and s1[i - 1] == s3[i + j - 1] and dp[i - 1][j]:
                    dp[i][j] = True
                if j > 0 and s2[j - 1] == s3[i + j - 1] and dp[i][j - 1]:
                    dp[i][j] = True
        return dp[m][n]
`,
  "same-tree": `
class Solution:
    def isSameTree(self, p, q):
        if not p and not q:
            return True
        if not p or not q:
            return False
        return p.val == q.val and self.isSameTree(p.left, q.left) and self.isSameTree(p.right, q.right)
`,
  "maximum-depth-of-binary-tree": `
class Solution:
    def maxDepth(self, root):
        if not root:
            return 0
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))
`,
  "subsets-ii": `
class Solution:
    def subsetsWithDup(self, nums):
        nums.sort()
        res = []

        def backtrack(start, path):
            res.append(path[:])
            for i in range(start, len(nums)):
                if i > start and nums[i] == nums[i - 1]:
                    continue
                path.append(nums[i])
                backtrack(i + 1, path)
                path.pop()

        backtrack(0, [])
        return res
`,
  "rotate-list": `
class Solution:
    def rotateRight(self, head, k):
        if not head or not head.next or k == 0:
            return head
        length = 1
        tail = head
        while tail.next:
            tail = tail.next
            length += 1
        k %= length
        if k == 0:
            return head
        tail.next = head
        steps = length - k
        new_tail = head
        for _ in range(steps - 1):
            new_tail = new_tail.next
        new_head = new_tail.next
        new_tail.next = None
        return new_head
`,
  "remove-duplicates-from-sorted-list-ii": `
class Solution:
    def deleteDuplicates(self, head):
        dummy = ListNode(0, head)
        prev = dummy
        while prev.next:
            cur = prev.next
            if cur.next and cur.val == cur.next.val:
                while cur.next and cur.val == cur.next.val:
                    cur = cur.next
                prev.next = cur.next
            else:
                prev = prev.next
        return dummy.next
`,
  combinations: `
class Solution:
    def combine(self, n, k):
        res = []

        def backtrack(start, path):
            if len(path) == k:
                res.append(path[:])
                return
            for i in range(start, n + 1):
                path.append(i)
                backtrack(i + 1, path)
                path.pop()

        backtrack(1, [])
        return res
`,
  "count-and-say": `
class Solution:
    def countAndSay(self, n):
        result = "1"
        for _ in range(n - 1):
            next_result = []
            i = 0
            while i < len(result):
                ch = result[i]
                count = 1
                while i + count < len(result) and result[i + count] == ch:
                    count += 1
                next_result.append(str(count))
                next_result.append(ch)
                i += count
            result = ''.join(next_result)
        return result
`,
  "3sum-closest": `
class Solution:
    def threeSumClosest(self, nums, target):
        nums.sort()
        n = len(nums)
        closest = nums[0] + nums[1] + nums[2]
        for i in range(n - 2):
            l, r = i + 1, n - 1
            while l < r:
                total = nums[i] + nums[l] + nums[r]
                if abs(total - target) < abs(closest - target):
                    closest = total
                if total < target:
                    l += 1
                elif total > target:
                    r -= 1
                else:
                    return total
        return closest
`,
  "substring-with-concatenation-of-all-words": `
class Solution:
    def findSubstring(self, s, words):
        if not s or not words:
            return []
        word_len = len(words[0])
        count = len(words)
        need = {}
        for w in words:
            need[w] = need.get(w, 0) + 1
        res = []
        for offset in range(word_len):
            left = offset
            seen = {}
            matches = 0
            for right in range(offset, len(s) - word_len + 1, word_len):
                word = s[right:right + word_len]
                if word in need:
                    seen[word] = seen.get(word, 0) + 1
                    matches += 1
                    while seen[word] > need[word]:
                        left_word = s[left:left + word_len]
                        seen[left_word] -= 1
                        matches -= 1
                        left += word_len
                    if matches == count:
                        res.append(left)
                else:
                    seen.clear()
                    matches = 0
                    left = right + word_len
        return res
`,
  "partition-list": `
class Solution:
    def partition(self, head, x):
        before_head = ListNode(0)
        after_head = ListNode(0)
        before = before_head
        after = after_head
        node = head
        while node:
            if node.val < x:
                before.next = node
                before = before.next
            else:
                after.next = node
                after = after.next
            node = node.next
        after.next = None
        before.next = after_head.next
        return before_head.next
`,
  "unique-paths-ii": `
class Solution:
    def uniquePathsWithObstacles(self, obstacleGrid):
        m, n = len(obstacleGrid), len(obstacleGrid[0])
        dp = [0] * n
        dp[0] = 1 if obstacleGrid[0][0] == 0 else 0
        for i in range(m):
            for j in range(n):
                if obstacleGrid[i][j] == 1:
                    dp[j] = 0
                elif j > 0:
                    dp[j] += dp[j - 1]
        return dp[n - 1]
`,
  "unique-binary-search-trees": `
class Solution:
    def numTrees(self, n):
        dp = [0] * (n + 1)
        dp[0] = 1
        for nodes in range(1, n + 1):
            for root in range(1, nodes + 1):
                dp[nodes] += dp[root - 1] * dp[nodes - root]
        return dp[n]
`,
  "n-queens-ii": `
class Solution:
    def totalNQueens(self, n):
        count = 0
        cols = set()
        diag1 = set()
        diag2 = set()

        def backtrack(row):
            nonlocal count
            if row == n:
                count += 1
                return
            for col in range(n):
                if col in cols or (row - col) in diag1 or (row + col) in diag2:
                    continue
                cols.add(col)
                diag1.add(row - col)
                diag2.add(row + col)
                backtrack(row + 1)
                cols.remove(col)
                diag1.remove(row - col)
                diag2.remove(row + col)

        backtrack(0)
        return count
`,
  "unique-binary-search-trees-ii": `
class Solution:
    def generateTrees(self, n):
        if n == 0:
            return []

        def build(lo, hi):
            if lo > hi:
                return [None]
            trees = []
            for root in range(lo, hi + 1):
                for left in build(lo, root - 1):
                    for right in build(root + 1, hi):
                        node = TreeNode(root)
                        node.left = left
                        node.right = right
                        trees.append(node)
            return trees

        return build(1, n)
`,

  /* ══════════════ Apple / Amazon / Meta / Zoho additions ══════════════ */

  "balanced-binary-tree": `
class Solution:
    def isBalanced(self, root):
        def height(node):
            if node is None:
                return 0
            left = height(node.left)
            right = height(node.right)
            if left < 0 or right < 0 or abs(left - right) > 1:
                return -1
            return 1 + max(left, right)

        return height(root) != -1
`,
  "convert-sorted-array-to-binary-search-tree": `
class Solution:
    def sortedArrayToBST(self, nums):
        def build(lo, hi):
            if lo > hi:
                return None
            mid = (lo + hi + 1) // 2
            node = TreeNode(nums[mid])
            node.left = build(lo, mid - 1)
            node.right = build(mid + 1, hi)
            return node

        return build(0, len(nums) - 1)
`,
  "construct-binary-tree-from-preorder-and-inorder-traversal": `
class Solution:
    def buildTree(self, preorder, inorder):
        idx = {val: i for i, val in enumerate(inorder)}
        self.pre = 0

        def build(lo, hi):
            if lo > hi:
                return None
            root_val = preorder[self.pre]
            self.pre += 1
            node = TreeNode(root_val)
            mid = idx[root_val]
            node.left = build(lo, mid - 1)
            node.right = build(mid + 1, hi)
            return node

        return build(0, len(inorder) - 1)
`,
  "valid-number": `
class Solution:
    def isNumber(self, s):
        s = s.strip()
        if not s:
            return False

        def valid_int(t):
            if not t:
                return False
            if t[0] in '+-':
                t = t[1:]
            return t.isdigit() and len(t) > 0

        def valid_decimal(t):
            if not t:
                return False
            if t[0] in '+-':
                t = t[1:]
            if t.count('.') > 1:
                return False
            intpart, _, frac = t.partition('.')
            if intpart == '' and frac == '':
                return False
            digits = intpart + frac
            return digits.isdigit() and digits != ''

        lower = s.lower()
        if 'e' in lower:
            base, _, exp = lower.partition('e')
            if 'e' in exp or not valid_int(exp):
                return False
            if '.' in base:
                return valid_decimal(base)
            return valid_int(base)
        if '.' in s:
            return valid_decimal(s)
        return valid_int(s)
`,
  "flatten-binary-tree-to-linked-list": `
class Solution:
    def flatten(self, root):
        cur = root
        while cur:
            if cur.left:
                pred = cur.left
                while pred.right:
                    pred = pred.right
                pred.right = cur.right
                cur.right = cur.left
                cur.left = None
            cur = cur.right
`,
  "best-time-to-buy-and-sell-stock": `
class Solution:
    def maxProfit(self, prices):
        best = 0
        lowest = prices[0] if prices else 0
        for p in prices:
            if p < lowest:
                lowest = p
            elif p - lowest > best:
                best = p - lowest
        return best
`,
  "decode-string": `
class Solution:
    def decodeString(self, s):
        stack = []
        cur = ""
        num = 0
        for ch in s:
            if ch.isdigit():
                num = num * 10 + int(ch)
            elif ch == '[':
                stack.append((cur, num))
                cur = ""
                num = 0
            elif ch == ']':
                prev, k = stack.pop()
                cur = prev + cur * k
            else:
                cur += ch
        return cur
`,
  "number-of-islands": `
class Solution:
    def numIslands(self, grid):
        rows, cols = len(grid), len(grid[0])
        count = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == '1':
                    count += 1
                    stack = [(r, c)]
                    grid[r][c] = '0'
                    while stack:
                        cr, cc = stack.pop()
                        for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == '1':
                                grid[nr][nc] = '0'
                                stack.append((nr, nc))
        return count
`,
  "move-zeroes": `
class Solution:
    def moveZeroes(self, nums):
        insert = 0
        for n in nums:
            if n != 0:
                nums[insert] = n
                insert += 1
        for i in range(insert, len(nums)):
            nums[i] = 0
`,
  "sort-even-and-odd-indices-independently": `
class Solution:
    def sortEvenOdd(self, nums):
        evens = sorted(nums[0::2])
        odds = sorted(nums[1::2], reverse=True)
        out = []
        for i in range(len(nums)):
            out.append(evens[i // 2] if i % 2 == 0 else odds[i // 2])
        return out
`,
  "compare-version-numbers": `
class Solution:
    def compareVersion(self, version1, version2):
        parts1 = [int(p) for p in version1.split('.')]
        parts2 = [int(p) for p in version2.split('.')]
        n = max(len(parts1), len(parts2))
        for i in range(n):
            a = parts1[i] if i < len(parts1) else 0
            b = parts2[i] if i < len(parts2) else 0
            if a < b:
                return -1
            if a > b:
                return 1
        return 0
`,
  "largest-number": `
class Solution:
    def largestNumber(self, nums):
        from functools import cmp_to_key
        strs = [str(n) for n in nums]
        strs.sort(key=cmp_to_key(
            lambda a, b: -1 if a + b > b + a else (1 if a + b < b + a else 0)
        ))
        out = "".join(strs)
        return "0" if out and out[0] == '0' else out
`,
  "rotate-array": `
class Solution:
    def rotate(self, nums, k):
        n = len(nums)
        k %= n
        nums[:] = nums[n - k:] + nums[:n - k]
`,
  "excel-sheet-column-number": `
class Solution:
    def titleToNumber(self, columnTitle):
        out = 0
        for ch in columnTitle:
            out = out * 26 + (ord(ch) - ord('A') + 1)
        return out
`,
  "find-winner-on-a-tic-tac-toe-game": `
class Solution:
    def tictactoe(self, moves):
        board = [[None] * 3 for _ in range(3)]
        for i, (r, c) in enumerate(moves):
            board[r][c] = i % 2
        lines = []
        for i in range(3):
            lines.append([(i, 0), (i, 1), (i, 2)])
            lines.append([(0, i), (1, i), (2, i)])
        lines.append([(0, 0), (1, 1), (2, 2)])
        lines.append([(0, 2), (1, 1), (2, 0)])
        for line in lines:
            vals = [board[r][c] for r, c in line]
            if vals[0] is not None and vals[0] == vals[1] == vals[2]:
                return "A" if vals[0] == 0 else "B"
        if len(moves) == 9:
            return "Draw"
        return "Pending"
`,
  "remove-all-occurrences-of-a-substring": `
class Solution:
    def removeOccurrences(self, s, part):
        while part in s:
            s = s.replace(part, "", 1)
        return s
`,
  "word-pattern": `
class Solution:
    def wordPattern(self, pattern, s):
        words = s.split()
        if len(pattern) != len(words):
            return False
        p2w = {}
        w2p = {}
        for p, w in zip(pattern, words):
            if p2w.setdefault(p, w) != w or w2p.setdefault(w, p) != p:
                return False
        return True
`,
  "non-overlapping-intervals": `
class Solution:
    def eraseOverlapIntervals(self, intervals):
        intervals.sort(key=lambda x: x[1])
        removed = 0
        end = float('-inf')
        for start, finish in intervals:
            if start >= end:
                end = finish
            else:
                removed += 1
        return removed
`,
  "replace-elements-with-greatest-element-on-right-side": `
class Solution:
    def replaceElements(self, arr):
        best = -1
        for i in range(len(arr) - 1, -1, -1):
            current = arr[i]
            arr[i] = best
            if current > best:
                best = current
        return arr
`,
  "happy-number": `
class Solution:
    def isHappy(self, n):
        seen = set()
        while n != 1 and n not in seen:
            seen.add(n)
            n = sum(int(d) ** 2 for d in str(n))
        return n == 1
`,
  "basic-calculator-ii": `
class Solution:
    def calculate(self, s):
        stack = []
        num = 0
        op = '+'
        for i, ch in enumerate(s):
            if ch.isdigit():
                num = num * 10 + int(ch)
            if (not ch.isdigit() and not ch.isspace()) or i == len(s) - 1:
                if op == '+':
                    stack.append(num)
                elif op == '-':
                    stack.append(-num)
                elif op == '*':
                    stack.append(stack.pop() * num)
                else:
                    top = stack.pop()
                    stack.append(int(top / num))
                op = ch
                num = 0
        return sum(stack)
`,
  "best-time-to-buy-and-sell-stock-ii": `
class Solution:
    def maxProfit(self, prices):
        out = 0
        for i in range(1, len(prices)):
            if prices[i] > prices[i - 1]:
                out += prices[i] - prices[i - 1]
        return out
`,
  "product-of-array-except-self": `
class Solution:
    def productExceptSelf(self, nums):
        n = len(nums)
        out = [1] * n
        left = 1
        for i in range(n):
            out[i] = left
            left *= nums[i]
        right = 1
        for i in range(n - 1, -1, -1):
            out[i] *= right
            right *= nums[i]
        return out
`,
  "find-the-duplicate-number": `
class Solution:
    def findDuplicate(self, nums):
        slow = fast = nums[0]
        while True:
            slow = nums[slow]
            fast = nums[nums[fast]]
            if slow == fast:
                break
        slow = nums[0]
        while slow != fast:
            slow = nums[slow]
            fast = nums[fast]
        return slow
`,
  "partition-equal-subset-sum": `
class Solution:
    def canPartition(self, nums):
        total = sum(nums)
        if total % 2:
            return False
        target = total // 2
        dp = [False] * (target + 1)
        dp[0] = True
        for n in nums:
            for t in range(target, n - 1, -1):
                if dp[t - n]:
                    dp[t] = True
        return dp[target]
`,
  "merge-strings-alternately": `
class Solution:
    def mergeAlternately(self, word1, word2):
        out = []
        for a, b in zip(word1, word2):
            out.append(a)
            out.append(b)
        if len(word1) > len(word2):
            out.append(word1[len(word2):])
        else:
            out.append(word2[len(word1):])
        return "".join(out)
`,
  "shuffle-the-array": `
class Solution:
    def shuffle(self, nums, n):
        out = []
        for i in range(n):
            out.append(nums[i])
            out.append(nums[i + n])
        return out
`,
  "reverse-vowels-of-a-string": `
class Solution:
    def reverseVowels(self, s):
        vowels = set('aeiouAEIOU')
        chars = list(s)
        i, j = 0, len(chars) - 1
        while i < j:
            if chars[i] not in vowels:
                i += 1
            elif chars[j] not in vowels:
                j -= 1
            else:
                chars[i], chars[j] = chars[j], chars[i]
                i += 1
                j -= 1
        return "".join(chars)
`,
  "integer-to-english-words": `
class Solution:
    def numberToWords(self, num):
        if num == 0:
            return "Zero"
        below20 = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
                   "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen",
                   "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen",
                   "Nineteen"]
        tens = ["", "Ten", "Twenty", "Thirty", "Forty", "Fifty", "Sixty",
                "Seventy", "Eighty", "Ninety"]

        def helper(n):
            if n == 0:
                return []
            if n < 20:
                return [below20[n]]
            if n < 100:
                return [tens[n // 10]] + helper(n % 10)
            if n < 1000:
                return [below20[n // 100], "Hundred"] + helper(n % 100)
            for value, name in ((10 ** 9, "Billion"), (10 ** 6, "Million"), (10 ** 3, "Thousand")):
                if n >= value:
                    return helper(n // value) + [name] + helper(n % value)
            return []

        return " ".join(helper(num))
`,
  "word-search-ii": `
class Solution:
    def findWords(self, board, words):
        trie = {}
        for w in words:
            node = trie
            for ch in w:
                node = node.setdefault(ch, {})
            node['$'] = w
        found = []
        rows, cols = len(board), len(board[0])

        def dfs(r, c, node):
            ch = board[r][c]
            nxt = node.get(ch)
            if nxt is None:
                return
            word = nxt.pop('$', None)
            if word is not None:
                found.append(word)
            board[r][c] = '#'
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and board[nr][nc] != '#':
                    dfs(nr, nc, nxt)
            board[r][c] = ch
            if not nxt:
                node.pop(ch)

        for r in range(rows):
            for c in range(cols):
                dfs(r, c, trie)
        return found
`,
  "diagonal-traverse": `
class Solution:
    def findDiagonalOrder(self, mat):
        if not mat or not mat[0]:
            return []
        rows, cols = len(mat), len(mat[0])
        out = []
        for d in range(rows + cols - 1):
            diag = []
            r = d if d < rows else rows - 1
            c = d - r
            while r >= 0 and c < cols:
                diag.append(mat[r][c])
                r -= 1
                c += 1
            # even diagonals travel DOWN-left (already bottom-up), odd travel UP-right
            if d % 2 == 1:
                diag.reverse()
            out.extend(diag)
        return out
`,
  "single-number": `
class Solution:
    def singleNumber(self, nums):
        out = 0
        for n in nums:
            out ^= n
        return out
`,
  "add-to-array-form-of-integer": `
class Solution:
    def addToArrayForm(self, num, k):
        out = []
        i = len(num) - 1
        carry = k
        while i >= 0 or carry > 0:
            if i >= 0:
                carry += num[i]
                i -= 1
            out.append(carry % 10)
            carry //= 10
        return out[::-1]
`,
  "longest-consecutive-sequence": `
class Solution:
    def longestConsecutive(self, nums):
        numset = set(nums)
        best = 0
        for n in numset:
            if n - 1 in numset:
                continue
            length = 1
            while n + length in numset:
                length += 1
            best = max(best, length)
        return best
`,
  "maximum-population-year": `
class Solution:
    def maximumPopulation(self, logs):
        delta = [0] * 101
        for birth, death in logs:
            delta[birth - 1950] += 1
            delta[death - 1950] -= 1
        best_year = 1950
        best = 0
        cur = 0
        for i in range(101):
            cur += delta[i]
            if cur > best:
                best = cur
                best_year = 1950 + i
        return best_year
`,
  "asteroid-collision": `
class Solution:
    def asteroidCollision(self, asteroids):
        stack = []
        for a in asteroids:
            while stack and a < 0 < stack[-1]:
                if stack[-1] == -a:
                    stack.pop()
                    break
                elif stack[-1] < -a:
                    stack.pop()
                    continue
                else:
                    break
            else:
                stack.append(a)
        return stack
`,
  "reverse-only-letters": `
class Solution:
    def reverseOnlyLetters(self, s):
        chars = list(s)
        i, j = 0, len(chars) - 1
        while i < j:
            if not chars[i].isalpha():
                i += 1
            elif not chars[j].isalpha():
                j -= 1
            else:
                chars[i], chars[j] = chars[j], chars[i]
                i += 1
                j -= 1
        return "".join(chars)
`,
  "minimum-time-difference": `
class Solution:
    def findMinDifference(self, timePoints):
        minutes = sorted(int(t[:2]) * 60 + int(t[3:]) for t in timePoints)
        best = 24 * 60 - minutes[-1] + minutes[0]
        for i in range(1, len(minutes)):
            if minutes[i] - minutes[i - 1] < best:
                best = minutes[i] - minutes[i - 1]
        return best
`,
  "coin-change": `
class Solution:
    def coinChange(self, coins, amount):
        INF = float('inf')
        dp = [0] + [INF] * amount
        for a in range(1, amount + 1):
            for c in coins:
                if c <= a and dp[a - c] + 1 < dp[a]:
                    dp[a] = dp[a - c] + 1
        return dp[amount] if dp[amount] != INF else -1
`,
  "longest-increasing-subsequence": `
class Solution:
    def lengthOfLIS(self, nums):
        import bisect
        tails = []
        for n in nums:
            i = bisect.bisect_left(tails, n)
            if i == len(tails):
                tails.append(n)
            else:
                tails[i] = n
        return len(tails)
`,
  "word-break": `
class Solution:
    def wordBreak(self, s, wordDict):
        words = set(wordDict)
        dp = [True] + [False] * len(s)
        for i in range(1, len(s) + 1):
            for j in range(i):
                if dp[j] and s[j:i] in words:
                    dp[i] = True
                    break
        return dp[len(s)]
`,
  "find-triangular-sum-of-an-array": `
class Solution:
    def triangularSum(self, nums):
        cur = list(nums)
        while len(cur) > 1:
            cur = [(cur[i] + cur[i + 1]) % 10 for i in range(len(cur) - 1)]
        return cur[0]
`,
  "reverse-words-in-a-string": `
class Solution:
    def reverseWords(self, s):
        return " ".join(reversed(s.split()))
`,
  "house-robber": `
class Solution:
    def rob(self, nums):
        take = skip = 0
        for n in nums:
            take, skip = skip + n, max(take, skip)
        return max(take, skip)
`,
  "find-the-winner-of-the-circular-game": `
class Solution:
    def findTheWinner(self, n, k):
        winner = 0
        for i in range(1, n + 1):
            winner = (winner + k) % i
        return winner + 1
`,
  "middle-of-the-linked-list": `
class Solution:
    def middleNode(self, head):
        slow = fast = head
        while fast and fast.next:
            slow = slow.next
            fast = fast.next.next
        return slow
`,
  "remove-all-adjacent-duplicates-in-string": `
class Solution:
    def removeDuplicates(self, s):
        stack = []
        for ch in s:
            if stack and stack[-1] == ch:
                stack.pop()
            else:
                stack.append(ch)
        return "".join(stack)
`,
  "isomorphic-strings": `
class Solution:
    def isIsomorphic(self, s, t):
        if len(s) != len(t):
            return False
        s2t = {}
        t2s = {}
        for a, b in zip(s, t):
            if s2t.setdefault(a, b) != b or t2s.setdefault(b, a) != a:
                return False
        return True
`,
  "binary-search": `
class Solution:
    def search(self, nums, target):
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                lo = mid + 1
            else:
                hi = mid - 1
        return -1
`,
  "cinema-seat-allocation": `
class Solution:
    def maxNumberOfFamilies(self, n, reservedSeats):
        from collections import defaultdict
        reserved = defaultdict(set)
        for r, c in reservedSeats:
            reserved[r].add(c)
        count = (n - len(reserved)) * 2
        for cols in reserved.values():
            left = not (cols & {2, 3, 4, 5})
            mid = not (cols & {4, 5, 6, 7})
            right = not (cols & {6, 7, 8, 9})
            if left and right:
                count += 2
            elif left or mid or right:
                count += 1
        return count
`,
  "palindrome-linked-list": `
class Solution:
    def isPalindrome(self, head):
        vals = []
        node = head
        while node:
            vals.append(node.val)
            node = node.next
        return vals == vals[::-1]
`,
  "remove-k-digits": `
class Solution:
    def removeKdigits(self, num, k):
        stack = []
        for ch in num:
            while k and stack and stack[-1] > ch:
                stack.pop()
                k -= 1
            stack.append(ch)
        if k:
            stack = stack[:len(stack) - k]
        out = "".join(stack).lstrip('0')
        return out if out else "0"
`,
  "first-unique-character-in-a-string": `
class Solution:
    def firstUniqChar(self, s):
        from collections import Counter
        counts = Counter(s)
        for i, ch in enumerate(s):
            if counts[ch] == 1:
                return i
        return -1
`,
  "the-latest-time-to-catch-a-bus": `
class Solution:
    def latestTimeCatchTheBus(self, buses, passengers, capacity):
        buses.sort()
        passengers.sort()
        pas_set = set(passengers)
        j = 0
        cap = 0
        last_boarded = None
        for b in buses:
            cap = 0
            while j < len(passengers) and passengers[j] <= b and cap < capacity:
                last_boarded = passengers[j]
                j += 1
                cap += 1
        if cap < capacity:
            t = buses[-1]
            while t in pas_set:
                t -= 1
            return t
        t = last_boarded
        while t in pas_set:
            t -= 1
        return t
`,
  "excel-sheet-column-title": `
class Solution:
    def convertToTitle(self, columnNumber):
        out = []
        while columnNumber > 0:
            columnNumber -= 1
            out.append(chr(ord('A') + columnNumber % 26))
            columnNumber //= 26
        return "".join(reversed(out))
`,
  "maximum-sum-of-an-hourglass": `
class Solution:
    def maxSum(self, grid):
        rows, cols = len(grid), len(grid[0])
        best = 0
        for r in range(rows - 2):
            for c in range(cols - 2):
                top = sum(grid[r][c:c + 3])
                mid = grid[r + 1][c + 1]
                bottom = sum(grid[r + 2][c:c + 3])
                if top + mid + bottom > best:
                    best = top + mid + bottom
        return best
`,
  "minimum-depth-of-binary-tree": `
class Solution:
    def minDepth(self, root):
        if root is None:
            return 0
        if root.left is None:
            return 1 + self.minDepth(root.right)
        if root.right is None:
            return 1 + self.minDepth(root.left)
        return 1 + min(self.minDepth(root.left), self.minDepth(root.right))
`,
  "convert-sorted-list-to-binary-search-tree": `
class Solution:
    def sortedListToBST(self, head):
        vals = []
        node = head
        while node:
            vals.append(node.val)
            node = node.next

        def build(lo, hi):
            if lo > hi:
                return None
            mid = (lo + hi + 1) // 2
            node = TreeNode(vals[mid])
            node.left = build(lo, mid - 1)
            node.right = build(mid + 1, hi)
            return node

        return build(0, len(vals) - 1)
`,
  "binary-tree-level-order-traversal-ii": `
class Solution:
    def levelOrderBottom(self, root):
        out = []
        if root is None:
            return out
        queue = [root]
        while queue:
            level = []
            nxt = []
            for node in queue:
                level.append(node.val)
                if node.left:
                    nxt.append(node.left)
                if node.right:
                    nxt.append(node.right)
            out.append(level)
            queue = nxt
        return out[::-1]
`,
  "permutation-sequence": `
class Solution:
    def getPermutation(self, n, k):
        import math
        digits = [str(i) for i in range(1, n + 1)]
        k -= 1
        out = []
        while digits:
            f = math.factorial(len(digits) - 1)
            out.append(digits.pop(k // f))
            k %= f
        return "".join(out)
`,
  "gray-code": `
class Solution:
    def grayCode(self, n):
        res = [0]
        for i in range(n):
            res += [r | (1 << i) for r in reversed(res)]
        return res
`,
  "scramble-string": `
class Solution:
    def isScramble(self, s1, s2):
        from functools import lru_cache

        @lru_cache(maxsize=None)
        def solve(a, b):
            if a == b:
                return True
            if sorted(a) != sorted(b):
                return False
            n = len(a)
            for i in range(1, n):
                if solve(a[:i], b[:i]) and solve(a[i:], b[i:]):
                    return True
                if solve(a[:i], b[n - i:]) and solve(a[i:], b[:n - i]):
                    return True
            return False

        return solve(s1, s2)
`,
};
