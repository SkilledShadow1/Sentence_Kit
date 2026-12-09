interface ComponentProps {
  name: string;
  tags: string[];
  type: "word" | "grammar";
  quantity: number;
  onQuantityChange: (newQuantity: number) => void;
  onEdit: () => void;
  color: string;
}

export function Component({
  name,
  tags,
  type,
  quantity,
  onQuantityChange,
  onEdit,
  color,
}: ComponentProps) {
  return (
    <div className="component" style={{ backgroundColor: color }}>
      <span className="component-type">{type === "word" ? "W" : "G"}</span>

      <div className="component-top" onClick={onEdit}>
        <h3 className="component-name">{name}</h3>

        <div className="component-quantity">
          <button
            onClick={(event) => {
                event.stopPropagation();
                onQuantityChange(quantity + 1);
            }}
            aria-label={`Increase ${name} quantity`}
          >
            +
          </button>

          <span>{quantity}</span>

          <button
            onClick={(event) => {
                event.stopPropagation();
                onQuantityChange(Math.max(0, quantity - 1));
            }}
            aria-label={`Decrease ${name} quantity`}
          >
            -
          </button>
        </div>
      </div>

      <div className="component-tags">
        <strong>Tags</strong>

        <div className="component-tags-list">
          <ul>
            {tags.map((tag, index) => (
              <li key={`${tag}-${index}`}>{tag}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
