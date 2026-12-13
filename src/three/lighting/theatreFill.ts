import { Color } from "three";

/**
 * The colour and strength of the Theatre set's fill light, written each frame
 * by TheatreScene and read by StageLighting. The light itself lives in
 * StageLighting so it always exists: adding or removing a light changes
 * every lit material's shader program, which hitches on scroll.
 */
export const theatreFill = { color: new Color("#ffd9a8"), intensity: 0 };
