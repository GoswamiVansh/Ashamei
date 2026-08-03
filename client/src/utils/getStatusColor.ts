import { PostStatus } from "../components/Blog/types";

export default function getStatusColor(status: string) {
  switch (status) {
    case PostStatus.Approved:
      return "bg-green-500";
    case PostStatus.Pending:
      return "bg-amber-500";
    case PostStatus.Draft:
      return "bg-gray-500";
    case PostStatus.Rejected:
      return "bg-red-500";
    case PostStatus.Deleted:
      return "bg-gray-800";
    default:
      return "bg-gray-500";
  }
}
