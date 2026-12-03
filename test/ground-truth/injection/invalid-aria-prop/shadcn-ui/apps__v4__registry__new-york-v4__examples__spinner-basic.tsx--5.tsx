import { Spinner } from "@/registry/new-york-v4/ui/spinner"

export default function SpinnerBasic() {
  return (
    <div aria-labeledby="title" className="flex flex-col items-center justify-center gap-8">
      <Spinner />
    </div>
  )
}
