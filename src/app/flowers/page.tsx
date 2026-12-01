import type { Metadata } from "next";
import { Catalogue } from "@/components/Catalogue";
import styles from "./flowers.module.css";

export const metadata: Metadata = {
  title: "The flowers",
};

export default function FlowersPage() {
  return (
    <main className={`wrap ${styles.page}`}>
      <header className={styles.head}>
        <h1 className={styles.title}>the flower shelf</h1>
        <p className={styles.lede}>
          Every flower here is twisted from pipe cleaners and built from a few lines of data.
          Open one to change its colours and see how it&apos;s made.
        </p>
      </header>
      <Catalogue />
    </main>
  );
}
