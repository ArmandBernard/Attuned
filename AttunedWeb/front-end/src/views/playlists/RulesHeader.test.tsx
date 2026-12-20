import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SetStateAction } from "react";
import { ConjunctionDto, ConjunctionTypeDto, MediaDto } from "@dtos";
import { RulesHeader } from "@views/playlists/RulesHeader.tsx";
import { EditingContext } from "@utils/EditingContext.ts";
import { resolveStateAction } from "@utils/resolveStateAction.ts";
import {
  getMediaFilter,
  getRulesGroup,
  isTopLevelShape,
} from "@views/playlists/isTopLevelShape.ts";
import {
  group,
  mediaGroup,
  stringRule,
  topLevel,
} from "@views/playlists/testRules.ts";

afterEach(cleanup);

const { And, Or } = ConjunctionTypeDto;

const music = [MediaDto.Music, MediaDto.MusicVideo];
const rulesGroup = (type = And) => group(type, [stringRule("a")]);

function renderHeader(
  rules: ConjunctionDto | null | undefined,
  editing = true,
) {
  const onToggle = vi.fn();
  const onChange = vi.fn();

  const result = render(
    <EditingContext.Provider value={[editing, () => {}]}>
      <RulesHeader rules={rules} onToggle={onToggle} onChange={onChange} />
    </EditingContext.Provider>,
  );

  /** What the rules become when the last change is applied to them */
  const applyChange = (previous: ConjunctionDto): ConjunctionDto => {
    const action = onChange.mock.calls.at(-1)?.[0] as
      | SetStateAction<ConjunctionDto>
      | undefined;

    if (!action) {
      throw new Error("onChange wasn't called");
    }

    return resolveStateAction(action, previous);
  };

  return { ...result, onToggle, onChange, applyChange };
}

/** The parts of the header that are text, in order. CSS puts the spaces between them, so they aren't in the text. */
function expectHeaderToRead(...parts: string[]) {
  const header = screen.getByRole("checkbox").closest("label")!.parentElement!;
  const read = Array.from(header.childNodes)
    .map((node) => node.textContent?.trim())
    .filter(Boolean);

  expect(read).toEqual(parts);
}

const dropdowns = () => screen.getAllByRole<HTMLSelectElement>("combobox");
const optionValues = (select: HTMLSelectElement) =>
  Array.from(select.options).map((o) => o.value);

describe("RulesHeader without rules", () => {
  it("only has the checkbox, unticked", () => {
    renderHeader(null);

    expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(false);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByText(/following rules/)).toBeNull();
  });

  it("is the same when the playlist has never had rules", () => {
    renderHeader(undefined);

    expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(false);
  });

  it("asks for rules when the checkbox is ticked", () => {
    const { onToggle } = renderHeader(null);

    fireEvent.click(screen.getByRole("checkbox"));

    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it("can't be ticked when not editing", () => {
    renderHeader(null, false);

    expect(screen.getByRole<HTMLInputElement>("checkbox").disabled).toBe(true);
  });
});

describe("RulesHeader with rules in the shape of iTunes", () => {
  it("has the checkbox ticked, and asks to remove the rules when unticked", () => {
    const { onToggle } = renderHeader(topLevel(music, rulesGroup()));

    const checkbox = screen.getByRole<HTMLInputElement>("checkbox");
    expect(checkbox.checked).toBe(true);

    fireEvent.click(checkbox);
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it("reads like the dialog in iTunes", () => {
    renderHeader(topLevel(music, rulesGroup()), false);

    expectHeaderToRead(
      "Match",
      "music",
      "for",
      "all",
      "of the following rules:",
    );
  });

  it("shows any for an OR group of rules", () => {
    renderHeader(topLevel(music, rulesGroup(Or)), false);

    expectHeaderToRead(
      "Match",
      "music",
      "for",
      "any",
      "of the following rules:",
    );
  });

  it("shows the media filter and conjunction when editing", () => {
    renderHeader(topLevel(music, rulesGroup(Or)));

    const [media, conjunction] = dropdowns();
    expect(media.value).toBe("music");
    expect(conjunction.value).toBe(Or);
  });

  it("offers the media filters of iTunes, but not a custom one", () => {
    renderHeader(topLevel(music, rulesGroup()));

    expect(optionValues(dropdowns()[0])).toEqual([
      "music",
      "movies",
      "tvShows",
      "podcasts",
      "audiobooks",
      "allMedia",
    ]);
  });

  it("labels the media filters", () => {
    renderHeader(topLevel(music, rulesGroup()));

    const labels = Array.from(dropdowns()[0].options).map((o) => o.text);
    expect(labels).toEqual([
      "music",
      "movies",
      "TV shows",
      "podcasts",
      "audiobooks",
      "all media",
    ]);
  });

  it("changes the media kinds when another media filter is chosen", () => {
    const rules = topLevel(music, rulesGroup());
    const { applyChange } = renderHeader(rules);

    fireEvent.change(dropdowns()[0], { target: { value: "podcasts" } });

    const changed = applyChange(rules);
    expect(changed.SubConjunctions[0]).toEqual(mediaGroup(MediaDto.Podcast));
    expect(changed.SubConjunctions[1]).toBe(rules.SubConjunctions[1]);
  });

  it("changes the group of rules, not the root, when all or any is chosen", () => {
    const rules = topLevel(music, rulesGroup(And));
    const { applyChange } = renderHeader(rules);

    fireEvent.change(dropdowns()[1], { target: { value: Or } });

    const changed = applyChange(rules);
    expect(changed.Type).toBe(And);
    expect(changed.SubConjunctions[0]).toBe(rules.SubConjunctions[0]);
    expect(changed.SubConjunctions[1].Type).toBe(Or);
    expect(changed.SubConjunctions[1].Rules).toEqual(
      rules.SubConjunctions[1].Rules,
    );
  });
});

describe("RulesHeader with rules for all media", () => {
  // Choosing all media used to leave the header with nothing to choose another from
  it("still shows the media filter and conjunction", () => {
    renderHeader(topLevel(undefined, rulesGroup(Or)));

    const [media, conjunction] = dropdowns();
    expect(media.value).toBe("allMedia");
    expect(conjunction.value).toBe(Or);
  });

  it("reads like the dialog in iTunes", () => {
    renderHeader(topLevel(undefined, rulesGroup()), false);

    expectHeaderToRead(
      "Match",
      "all media",
      "for",
      "all",
      "of the following rules:",
    );
  });

  it("can go back to a media filter", () => {
    const rules = topLevel(undefined, rulesGroup());
    const { applyChange } = renderHeader(rules);

    fireEvent.change(dropdowns()[0], { target: { value: "movies" } });

    const changed = applyChange(rules);
    expect(isTopLevelShape(changed) && getMediaFilter(changed)).toBe("movies");
  });

  it("changes the group of rules when all or any is chosen", () => {
    const rules = topLevel(undefined, rulesGroup(And));
    const { applyChange } = renderHeader(rules);

    fireEvent.change(dropdowns()[1], { target: { value: Or } });

    const changed = applyChange(rules);
    expect(isTopLevelShape(changed) && getRulesGroup(changed).Type).toBe(Or);
  });
});

describe("RulesHeader with media kinds that iTunes doesn't offer", () => {
  const rules = () =>
    topLevel([MediaDto.Music, MediaDto.Podcast], rulesGroup());

  it("shows custom, which can be chosen from", () => {
    renderHeader(rules());

    const [media] = dropdowns();
    expect(media.value).toBe("custom");
    expect(optionValues(media)).toContain("custom");
  });

  it("keeps the media kinds when custom is chosen again", () => {
    const { onChange } = renderHeader(rules());

    fireEvent.change(dropdowns()[0], { target: { value: "custom" } });

    expect(onChange).not.toHaveBeenCalled();
  });

  it("can change to a media filter", () => {
    const original = rules();
    const { applyChange } = renderHeader(original);

    fireEvent.change(dropdowns()[0], { target: { value: "music" } });

    const changed = applyChange(original);
    expect(isTopLevelShape(changed) && getMediaFilter(changed)).toBe("music");
  });
});

describe("RulesHeader with rules in another shape", () => {
  const unusual = () =>
    group(And, [], [mediaGroup(MediaDto.Music), rulesGroup(), rulesGroup(Or)]);

  it("only says what the rules are, with nothing to choose", () => {
    renderHeader(unusual());

    expect(screen.queryByRole("combobox")).toBeNull();
    expectHeaderToRead("Match", "the following rules:");
  });

  it("is still ticked", () => {
    renderHeader(unusual());

    expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(true);
  });
});
