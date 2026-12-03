<template>
    <DocSectionText v-bind="$attrs">
        <p style="color: #999; background: #fff">Adds PrimeVue to your existing project.</p>
    </DocSectionText>
    <DocSectionCode :code="code" hideToggleCode hideStackBlitz />
</template>

<script>
export default {
    data() {
        return {
            code: {
                basic: `
prime vue install
`
            }
        };
    }
};
</script>
