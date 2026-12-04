import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";

const SortableRow = ({ id, index, total, onMoveUp, onMoveDown }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
        isDragging ? "border-cyan-400 bg-cyan-500/15 shadow-lg" : "border-white/10 bg-white/5 text-slate-200"
      }`}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${id} section`}
          className="cursor-grab rounded p-1 text-slate-400 hover:bg-white/5 hover:text-cyan-300 active:cursor-grabbing"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <span className="capitalize font-medium">{id.replace("_", " ")}</span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => onMoveUp(index)}
          aria-label={`Move ${id} up`}
          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <ArrowUp className="h-3 w-3" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={() => onMoveDown(index)}
          aria-label={`Move ${id} down`}
          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <ArrowDown className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};

export default function SortableSectionList({ sectionOrder = [], onChange }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sectionOrder.indexOf(active.id);
    const newIndex = sectionOrder.indexOf(over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onChange?.(arrayMove(sectionOrder, oldIndex, newIndex));
    }
  };

  const moveIndex = (fromIndex, delta) => {
    const toIndex = fromIndex + delta;
    if (toIndex < 0 || toIndex >= sectionOrder.length) return;
    onChange?.(arrayMove(sectionOrder, fromIndex, toIndex));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={sectionOrder} strategy={verticalListSortingStrategy}>
        <div className="grid gap-2 md:grid-cols-2">
          {sectionOrder.map((id, idx) => (
            <SortableRow
              key={id}
              id={id}
              index={idx}
              total={sectionOrder.length}
              onMoveUp={(i) => moveIndex(i, -1)}
              onMoveDown={(i) => moveIndex(i, 1)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
