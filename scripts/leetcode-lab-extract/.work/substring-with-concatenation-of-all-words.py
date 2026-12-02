import sys, json


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def _deserialize_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    queue = [root]
    i = 1
    while queue and i < len(arr):
        node = queue.pop(0)
        if i < len(arr):
            v = arr[i]
            i += 1
            if v is not None:
                node.left = TreeNode(v)
                queue.append(node.left)
        if i < len(arr):
            v = arr[i]
            i += 1
            if v is not None:
                node.right = TreeNode(v)
                queue.append(node.right)
    return root


def _serialize_tree(root):
    if root is None:
        return []
    out = []
    queue = [root]
    while queue:
        node = queue.pop(0)
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out


def _deserialize_list(arr):
    dummy = ListNode(0)
    cur = dummy
    for v in arr:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next


def _serialize_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out


def _canon(value):
    if isinstance(value, list):
        return sorted(
            [_canon(v) for v in value],
            key=lambda x: json.dumps(x, separators=(',', ':')),
        )
    return value


def _read_args():
    vals = []
    for line in sys.stdin:
        line = line.strip()
        if line == "":
            continue
        vals.append(json.loads(line))
    return vals

# ── reference solution ──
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

def _main():
    _vals = _read_args()
    _sol = Solution()
    s = _vals[0]
    words = _vals[1]
    _result = _sol.findSubstring(s, words)
    _args = [s, words]  # deserialized arguments, in order
    _out = _result
    _out = _out
    _out = _canon(_out)
    if isinstance(_out, float):
        _out = round(_out, 5)
    sys.stdout.write(json.dumps(_out, separators=(',', ':')))


if __name__ == '__main__':
    _main()
