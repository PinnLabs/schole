import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/require-owner";
import {
  createAuthor,
  deleteAuthor,
  listAuthors,
  renameAuthor,
} from "@/lib/library";

export const dynamic = "force-dynamic";
async function add(form: FormData) {
  "use server";
  await requireOwner();
  await createAuthor(String(form.get("name") ?? ""));
  revalidatePath("/library/authors");
}
async function rename(id: string, form: FormData) {
  "use server";
  await requireOwner();
  await renameAuthor(id, String(form.get("name") ?? ""));
  revalidatePath("/library/authors");
}
async function remove(id: string) {
  "use server";
  await requireOwner();
  await deleteAuthor(id);
  revalidatePath("/library/authors");
}
export default async function AuthorsPage() {
  await requireOwner();
  const authors = await listAuthors();
  return (
    <main>
      <nav>
        <Link href="/library">Library</Link>
      </nav>
      <h1>Authors</h1>
      <form action={add}>
        <label>
          Name <input name="name" required maxLength={200} />
        </label>
        <button type="submit">Add author</button>
      </form>
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {authors.map((author) => (
            <tr key={author.id}>
              <td>
                <form
                  id={`rename-${author.id}`}
                  action={rename.bind(null, author.id)}
                >
                  <input
                    name="name"
                    aria-label="Author name"
                    defaultValue={author.name}
                    required
                    maxLength={200}
                  />
                </form>
              </td>
              <td>
                <button form={`rename-${author.id}`} type="submit">
                  Save
                </button>{" "}
                <form action={remove.bind(null, author.id)}>
                  <button type="submit">Delete</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
