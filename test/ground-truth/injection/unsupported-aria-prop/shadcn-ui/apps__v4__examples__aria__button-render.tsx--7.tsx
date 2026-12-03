"use client"

import { buttonVariants } from "@/styles/aria-nova/ui/button"

export default function ButtonRender() {
  return (
    <a aria-checked="true"
      href="#"
      className={buttonVariants({ variant: "secondary", size: "sm" })}
    >
      Login
    </a>
  )
}
