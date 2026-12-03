<script lang="ts" setup>
import { downloadCsv, type CsvValue } from "~/utils/csv";

const props = defineProps<{
  filename: string;
  headers: string[];
  rows: CsvValue[][];
}>();

function download() {
  downloadCsv(props.filename, props.headers, props.rows);
}
</script>

<template>
  <AdminButton variant="light" @click="download">
    Descargar CSV
  </AdminButton>
</template>
