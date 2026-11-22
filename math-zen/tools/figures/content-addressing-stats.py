# The numbers in the tables of the content addressing note.
#
#   python3 tools/figures/content-addressing-stats.py           # collision table and avalanche counts
#   python3 tools/figures/content-addressing-stats.py --speed   # also measure SHA-256 and BLAKE3 throughput
#
# Everything is printed as Markdown, ready to paste into the note.
#
# 1. Collision table. For n objects with independent uniform b-bit IDs and
#    N = 2^b, x = n(n-1)/(2N). The note proves 1 - e^(-x) <= P(collision) <= x.
#    The table prints 1 - e^(-x). The exact value is 1 - prod_{i<n}(1 - i/N),
#    and |log(1-P_exact) - log(1-P_shown)| <= sum_i (i/N)^2 / (1 - i/N) <= n^3/(3N^2)
#    (for n <= N/2), which is checked here to be too small to change a printed digit.
# 2. Avalanche. Flip one random bit of a random 32-byte message and count how
#    many of the 256 output bits of SHA-256 change, many times, with a fixed seed.
# 3. Throughput (--speed). Builds a tiny Rust program against the blake3 and
#    sha2 crates (offline, from the local cargo cache) in a temporary folder and
#    times one-threaded hashing of buffers of several sizes; also times Python's
#    hashlib.sha256 (OpenSSL). Best of several runs, in GB/s (10^9 bytes/s).
import hashlib, math, os, platform, random, subprocess, sys, tempfile, time
from decimal import Decimal, getcontext

getcontext().prec = 60

NS = [10**6, 10**9, 10**12, 10**15]
BS = [64, 128, 160, 256]
SUP = str.maketrans('0123456789-', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻')


def collision(n, b):
    """(1 - e^-x, x, bound on the error of log(1-P)) for n uniform b-bit IDs"""
    N = Decimal(2) ** b
    x = Decimal(n) * (n - 1) / (2 * N)
    p = -math.expm1(-float(x)) if x < 700 else 1.0
    err = Decimal(n) ** 3 / (3 * N * N) if n <= N / 2 else None
    return p, x, err


def tex(p, x):
    """a probability as KaTeX, two significant digits"""
    if p >= 0.9999:
        # P >= 1 - e^-x > 1 - 10^-k with k = floor(x log10 e)
        k = math.floor(float(x) / math.log(10))
        return f'$> 1 - 10^{{-{k:,}}}$'.replace(',', '{,}') if k >= 4 else f'${p:.4f}$'
    if p >= 1e-3:
        return f'${p:.2g}$'
    m, e = f'{p:.1e}'.split('e')
    return f'${m} \\times 10^{{{int(e)}}}$'


def collision_table():
    print('| Objects $n$ | ' + ' | '.join(f'$b = {b}$' for b in BS) + ' |')
    print('| --- | ' + ' | '.join('---' for _ in BS) + ' |')
    for n in NS:
        cells = []
        for b in BS:
            p, x, err = collision(n, b)
            if p < 0.9999:
                # the exact value differs from 1 - e^-x by a factor e^(+-err) on 1 - P,
                # so by at most about err * (1 - p) on P: far below the second digit.
                assert err is not None and float(err) * (1 - p) < 1e-3 * p, (n, b)
            cells.append(tex(p, x))
        print(f'| $10^{{{round(math.log10(n))}}}$ | ' + ' | '.join(cells) + ' |')
    print()
    for b in BS:
        print(f'b = {b}: n for P = 1/2 is about 1.1774 * 2^(b/2) = {1.1774 * 2 ** (b / 2):.3g}')
    print()


def avalanche(trials=100_000, seed=20261123):
    rng = random.Random(seed)
    counts = []
    for _ in range(trials):
        msg = bytearray(rng.randbytes(32))
        a = int.from_bytes(hashlib.sha256(msg).digest(), 'big')
        bit = rng.randrange(256)
        msg[bit // 8] ^= 1 << (bit % 8)
        b = int.from_bytes(hashlib.sha256(msg).digest(), 'big')
        counts.append(bin(a ^ b).count('1'))
    mean = sum(counts) / trials
    sd = math.sqrt(sum((c - mean) ** 2 for c in counts) / (trials - 1))
    print(f'Avalanche, SHA-256, {trials:,} one-bit flips of random 32-byte messages (seed {seed}):')
    print(f'  output bits changed: mean {mean:.2f}, sd {sd:.2f}, min {min(counts)}, max {max(counts)}')
    print(f'  a fair coin per bit would give mean 128, sd {math.sqrt(64):.2f}')
    print()


RUST = r'''
use std::hint::black_box;
use std::time::Instant;
use sha2::Digest;
fn best(buf: &[u8], f: &dyn Fn(&[u8]) -> [u8; 32]) -> f64 {
    let mut best = 0f64;
    for _ in 0..7 {
        let start = Instant::now();
        let mut bytes = 0usize;
        while start.elapsed().as_secs_f64() < 0.4 {
            for _ in 0..16 { black_box(f(black_box(buf))); bytes += buf.len(); }
        }
        best = best.max(bytes as f64 / start.elapsed().as_secs_f64() / 1e9);
    }
    best
}
fn main() {
    for size in [4096usize, 65536, 1 << 24] {
        let buf: Vec<u8> = (0..size).map(|i| (i * 2654435761usize >> 13) as u8).collect();
        let b3 = best(&buf, &|d| *blake3::hash(d).as_bytes());
        let s2 = best(&buf, &|d| sha2::Sha256::digest(d).into());
        println!("{} {:.3} {:.3}", size, s2, b3);
    }
}
'''


def speed():
    with tempfile.TemporaryDirectory() as tmp:
        os.makedirs(os.path.join(tmp, 'src'))
        open(os.path.join(tmp, 'Cargo.toml'), 'w').write(
            '[package]\nname = "hashbench"\nversion = "0.1.0"\nedition = "2021"\n'
            '[dependencies]\nblake3 = "=1.8.7"\nsha2 = "=0.10.9"\n'
            '[profile.release]\nopt-level = 3\ncodegen-units = 1\n')
        open(os.path.join(tmp, 'src', 'main.rs'), 'w').write(RUST)
        env = dict(os.environ, CARGO_TARGET_DIR=os.path.join(tmp, 'target'))
        out = subprocess.run(['cargo', 'run', '--release', '--offline', '--quiet'], cwd=tmp, env=env,
                             check=True, capture_output=True, text=True).stdout
    rust = {int(s): (float(a), float(b)) for s, a, b in (line.split() for line in out.strip().splitlines())}

    def openssl(size):
        buf = bytes((i * 2654435761 >> 13) & 255 for i in range(size))
        best = 0.0
        for _ in range(7):
            start = time.perf_counter(); done = 0
            while time.perf_counter() - start < 0.4:
                for _ in range(16): hashlib.sha256(buf).digest(); done += size
            best = max(best, done / (time.perf_counter() - start) / 1e9)
        return best

    rustc = subprocess.run(['rustc', '--version'], capture_output=True, text=True).stdout.strip()
    cpu = subprocess.run(['sysctl', '-n', 'machdep.cpu.brand_string'], capture_output=True, text=True).stdout.strip() or platform.processor()
    print(f'Throughput, one thread, best of 7 runs of 0.4 s, GB/s. {cpu}, {platform.system()} {platform.mac_ver()[0] or platform.release()},')
    print(f'{rustc}, crates blake3 1.8.7 and sha2 0.10.9; Python {platform.python_version()} hashlib ({__import__("ssl").OPENSSL_VERSION}).')
    print('| Input size | SHA-256 (sha2) | SHA-256 (hashlib/OpenSSL) | BLAKE3 (blake3) |')
    print('| --- | --- | --- | --- |')
    for size, (s2, b3) in rust.items():
        name = f'{size // 1024} KiB' if size < 1 << 20 else f'{size >> 20} MiB'
        print(f'| {name} | {s2:.2f} | {openssl(size):.2f} | {b3:.2f} |')


if __name__ == '__main__':
    collision_table()
    avalanche()
    if '--speed' in sys.argv:
        speed()
