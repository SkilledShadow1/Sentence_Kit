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
          <div className="component-quantity-controls">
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

          <small>{quantity === 1 ? "term added" : "terms added"}</small>
        </div>
      </div>

      <div className="component-tags">
        <strong>Tags</strong>

        <div className="component-tags-list">
          <div className="component-tags-container">
            {tags.map((tag) => (
              <span className="component-tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
