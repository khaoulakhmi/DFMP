import type { SpecificationStatus } from "../../generated/prisma/enums";
import { conflictError } from "../../utils/AppError";

// Content can change while DRAFT or PUBLISHED; after that the cahier is locked.
export const isLocked = (status: SpecificationStatus) =>
    status === "VALIDATED" || status === "ATTRIBUTED";

export const lockedError = () =>
    conflictError("SPECIFICATION_LOCKED", "A validated or attributed cahier des charges can no longer be edited");

// The only forward steps after publishing, and the status each one requires.
const REQUIRED_STATUS = {
    VALIDATED: "PUBLISHED",
    ATTRIBUTED: "VALIDATED",
} as const satisfies Record<"VALIDATED" | "ATTRIBUTED", SpecificationStatus>;

export const assertCanMoveTo = (current: SpecificationStatus, next: "VALIDATED" | "ATTRIBUTED") => {
    if (current !== REQUIRED_STATUS[next]) {
        throw conflictError(
            "INVALID_SPECIFICATION_TRANSITION",
            `A cahier des charges must be ${REQUIRED_STATUS[next]} to become ${next}`,
        );
    }
};

// A request that only carries tendering data is not an edit of the cahier itself.
export const editsContent = (data: object) => Object.keys(data).some(key => key !== "tendering");