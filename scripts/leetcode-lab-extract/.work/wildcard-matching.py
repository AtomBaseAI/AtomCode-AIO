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

def _main():
    _vals = _read_args()
    _sol = Solution()
    s = _vals[0]
    p = _vals[1]
    _result = _sol.isMatch(s, p)
    _args = [s, p]  # deserialized arguments, in order
    _out = _result
    _out = _out
    if isinstance(_out, float):
        _out = round(_out, 5)
    sys.stdout.write(json.dumps(_out, separators=(',', ':')))


if __name__ == '__main__':
    _main()
