import { formatDistance, haversineDistanceMeters } from "../../geo/haversine";

describe("Spatial Utility: haversineDistanceMeters", () => {
  it("mengembalikan 0 meter untuk dua koordinat yang identik", () => {
    const bandung = { latitude: -6.9175, longitude: 107.6191 };
    expect(haversineDistanceMeters(bandung, bandung)).toBe(0);
  });

  it("menghitung jarak Bandung ke Jakarta secara akurat (~118 km)", () => {
    const bandung = { latitude: -6.9175, longitude: 107.6191 };
    const jakarta = { latitude: -6.2088, longitude: 106.8456 };

    const meters = haversineDistanceMeters(bandung, jakarta);
    expect(meters).toBeGreaterThan(115_000);
    expect(meters).toBeLessThan(122_000);
  });

  it("bersifat simetris antara titik A -> B dan B -> A", () => {
    const pointA = { latitude: -7.9211, longitude: 112.5993 }; // Malang
    const pointB = { latitude: -7.2575, longitude: 112.7521 }; // Surabaya

    expect(haversineDistanceMeters(pointA, pointB)).toBeCloseTo(
      haversineDistanceMeters(pointB, pointA),
      6,
    );
  });

  it("menghitung perpindahan 1 derajat lintang mendekati ~111.19 km", () => {
    const p1 = { latitude: 0, longitude: 110 };
    const p2 = { latitude: 1, longitude: 110 };

    const meters = haversineDistanceMeters(p1, p2);
    expect(meters).toBeGreaterThan(111_000);
    expect(meters).toBeLessThan(111_400);
  });

  it("menangani titik antipodal tanpa menghasilkan NaN", () => {
    const northPole = { latitude: 90, longitude: 0 };
    const southPole = { latitude: -90, longitude: 0 };

    const meters = haversineDistanceMeters(northPole, southPole);
    expect(Number.isFinite(meters)).toBe(true);
    expect(meters).toBeCloseTo(Math.PI * 6_371_000, -1);
  });
});

describe("Spatial Utility: formatDistance", () => {
  it("mengembalikan '--' untuk nilai negatif, NaN, dan Infinity", () => {
    expect(formatDistance(-10)).toBe("--");
    expect(formatDistance(Number.NaN)).toBe("--");
    expect(formatDistance(Number.POSITIVE_INFINITY)).toBe("--");
  });

  it("memformat jarak di bawah 1000 meter dalam satuan meter bulat", () => {
    expect(formatDistance(0)).toBe("0 m");
    expect(formatDistance(259.6)).toBe("260 m");
    expect(formatDistance(999.4)).toBe("999 m");
  });

  it("memformat jarak >= 1000 meter dalam satuan kilometer dengan 1 desimal", () => {
    expect(formatDistance(1000)).toBe("1.0 km");
    expect(formatDistance(1540)).toBe("1.5 km");
    expect(formatDistance(12_860)).toBe("12.9 km");
  });
});
