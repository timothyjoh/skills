import React from "react";
import { Composition, Folder } from "remotion";
import project from "./data/project.json";
import { styles } from "./styles";
import { StyleFrame } from "./lib/StyleFrame";

export const RemotionRoot: React.FC = () => {
  const { width, height, fps, durationInFrames } = project;
  const ids = project.styles.filter((id) => styles[id]);
  return (
    <>
      <Folder name="styles">
        {ids.map((id) => (
          <Composition
            key={id}
            id={id}
            component={StyleFrame}
            defaultProps={{ styleId: id }}
            width={width}
            height={height}
            fps={fps}
            durationInFrames={durationInFrames}
          />
        ))}
      </Folder>
    </>
  );
};
