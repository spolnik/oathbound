export function BuildingArt({ id }: { id: number }) {
  return (
    <span aria-hidden className="buildingArt">
      <i
        style={{
          backgroundPosition:
            (id % 3) * 50 + "% " + Math.floor(id / 3) * 50 + "%",
        }}
      />
    </span>
  );
}
