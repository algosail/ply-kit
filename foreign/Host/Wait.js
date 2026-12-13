// The task bridge shared by the node listener and the worker host.
import { Effect, perform } from "@plylang/effect"
import { fork } from "@plylang/task"

export function wait(future) {
  return new Promise((resolve, reject) => {
    try {
      perform(
        fork(future, (value) =>
          Effect(() => {
            resolve(value)
          }),
        ),
      )
    } catch (error) {
      reject(error)
    }
  })
}

export function textOf(error) {
  if (typeof error === "string") return error
  if (error && typeof error.message === "string") return error.message
  return String(error)
}
