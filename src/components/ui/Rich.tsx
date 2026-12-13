import { Fragment } from "react";
import { parseRich } from "../../utils/rich";
import { ExtLink } from "./ExtLink";

export function Rich({ text }: { text: string }) {
  return (
    <>
      {parseRich(text).map((tok, i) => {
        if (tok.t === "strong") return <strong key={i}>{tok.v}</strong>;
        if (tok.t === "em") return <em key={i}>{tok.v}</em>;
        if (tok.t === "link")
          return tok.href.startsWith("#") ? (
            <a key={i} href={tok.href}>
              {tok.v}
            </a>
          ) : (
            <ExtLink key={i} href={tok.href}>
              {tok.v}
            </ExtLink>
          );
        return <Fragment key={i}>{tok.v}</Fragment>;
      })}
    </>
  );
}
