import argparse
import json
import random
from typing import List, Tuple


def neighbors(rows: int, cols: int, r: int, c: int) -> List[Tuple[int, int]]:
    coords = []
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            if dr == 0 and dc == 0:
                continue
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols:
                coords.append((nr, nc))
    return coords


def generate_board(rows: int, cols: int, mines: int, seed: int | None = None) -> List[List[str]]:
    if mines >= rows * cols:
        raise ValueError("Mine count must be smaller than total cells.")

    rng = random.Random(seed)
    all_cells = [(r, c) for r in range(rows) for c in range(cols)]
    mine_positions = set(rng.sample(all_cells, mines))

    board = [["0" for _ in range(cols)] for _ in range(rows)]
    for r, c in mine_positions:
        board[r][c] = "*"

    for r in range(rows):
        for c in range(cols):
            if board[r][c] == "*":
                continue
            count = sum(1 for nr, nc in neighbors(rows, cols, r, c) if (nr, nc) in mine_positions)
            board[r][c] = str(count)

    return board


def render_ascii(board: List[List[str]]) -> str:
    return "\n".join(" ".join("." if cell == "0" else cell for cell in row) for row in board)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate and inspect a minefield board.")
    parser.add_argument("--rows", type=int, default=9)
    parser.add_argument("--cols", type=int, default=9)
    parser.add_argument("--mines", type=int, default=10)
    parser.add_argument("--seed", type=int, default=None)
    parser.add_argument("--json-out", type=str, default=None)
    args = parser.parse_args()

    board = generate_board(args.rows, args.cols, args.mines, args.seed)
    print(render_ascii(board))

    if args.json_out:
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump({"rows": args.rows, "cols": args.cols, "mines": args.mines, "board": board}, f, indent=2)


if __name__ == "__main__":
    main()