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

def _main():
    _vals = _read_args()
    _sol = Solution()
    board = _vals[0]
    _result = _sol.solveSudoku(board)
    _args = [board]  # deserialized arguments, in order
    _out = _args[0]
    _out = _out
    if isinstance(_out, float):
        _out = round(_out, 5)
    sys.stdout.write(json.dumps(_out, separators=(',', ':')))


if __name__ == '__main__':
    _main()
